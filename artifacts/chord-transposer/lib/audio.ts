import { File, Paths } from "expo-file-system";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { PitchDetector } from "pitchy";

export type PitchInfo = {
  frequency: number | null;
  clarity: number;
};

type NativePermission = {
  granted?: boolean;
};

type NativeAudioSample = {
  timestamp?: number;
  channels?: Array<{
    frames?: number[];
  }>;
};

type NativeAudioPlayer = {
  currentTime: number;
  isAudioSamplingSupported: boolean;
  isLoaded: boolean;
  pause: () => void;
  play: () => void;
  playing: boolean;
  replace: (source: { uri: string } | null) => void;
  seekTo: (seconds: number) => Promise<void>;
  setAudioSamplingEnabled?: (enabled: boolean) => void;
  volume: number;
  addListener: (
    eventName: string,
    listener: (sample: NativeAudioSample) => void,
  ) => { remove: () => void };
  remove?: () => void;
};

type NativeAudioRecorder = {
  getStatus: () => { isRecording: boolean; url: string | null };
  pause: () => void;
  prepareToRecordAsync: (options?: unknown) => Promise<void>;
  record: (options?: { forDuration?: number }) => void;
  stop: () => Promise<void>;
  uri: string | null;
  remove?: () => void;
};

type NativeAudioApi = {
  AudioModule: {
    AudioRecorder: new (options?: unknown) => NativeAudioRecorder;
  };
  createAudioPlayer: (
    source?: { uri: string } | null,
    options?: { updateInterval?: number; keepAudioSessionActive?: boolean },
  ) => NativeAudioPlayer;
  requestRecordingPermissionsAsync: () => Promise<NativePermission>;
  setAudioModeAsync: (mode: Record<string, unknown>) => Promise<void>;
};

const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const NATIVE_RECORDING_OPTIONS = {
  extension: ".m4a",
  sampleRate: 22050,
  numberOfChannels: 1,
  bitRate: 96000,
  isMeteringEnabled: false,
  android: {
    extension: ".m4a",
    outputFormat: "mpeg4",
    audioEncoder: "aac",
    sampleRate: 22050,
    audioSource: "mic",
  },
  ios: {
    extension: ".m4a",
    sampleRate: 22050,
    outputFormat: "aac ",
    audioQuality: 127,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: "audio/webm",
    bitsPerSecond: 96000,
  },
} as const;

const NATIVE_RECORDING_DURATION_MS = 1600;
const NATIVE_WINDOW_SIZE = 2048;
const NATIVE_HOP_SIZE = 512;
const ASSUMED_SAMPLE_RATE = 44100;
const AUDIO_SAMPLE_UPDATE = "audioSampleUpdate";
const PITCH_SMOOTHING_WINDOW = 5;
const NATIVE_PREVIEW_SAMPLE_RATE = 24000;

let nativeAudioApiCache: NativeAudioApi | null | undefined;
let nativePreviewPlayer: NativeAudioPlayer | null = null;
let nativePreviewFile: File | null = null;

export function frequencyToMidi(freq: number): number {
  return Math.round(12 * Math.log2(freq / 440) + 69);
}

export function midiToNoteName(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12]!;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function centsOff(freq: number, midi: number): number {
  const target = midiToFreq(midi);
  return 1200 * Math.log2(freq / target);
}

export const GUITAR_STRINGS = [
  { name: "E", midi: 40, freq: 82.41 },
  { name: "A", midi: 45, freq: 110.0 },
  { name: "D", midi: 50, freq: 146.83 },
  { name: "G", midi: 55, freq: 196.0 },
  { name: "B", midi: 59, freq: 246.94 },
  { name: "e", midi: 64, freq: 329.63 },
] as const;

export function nearestGuitarString(freq: number) {
  let best: (typeof GUITAR_STRINGS)[number] = GUITAR_STRINGS[0]!;
  let bestDiff = Infinity;
  for (const s of GUITAR_STRINGS) {
    const diff = Math.abs(12 * Math.log2(freq / s.freq));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = s;
    }
  }
  return best;
}

export function isWebAudioSupported(): boolean {
  if (Platform.OS !== "web") return false;
  if (typeof navigator === "undefined") return false;
  if (!navigator.mediaDevices?.getUserMedia) return false;
  if (typeof window === "undefined") return false;
  const W = window as unknown as {
    AudioContext?: unknown;
    webkitAudioContext?: unknown;
  };
  return !!(W.AudioContext || W.webkitAudioContext);
}

type AudioCtor = new () => AudioContext;

function createAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const W = window as unknown as {
    AudioContext?: AudioCtor;
    webkitAudioContext?: AudioCtor;
  };
  const Ctor = W.AudioContext || W.webkitAudioContext;
  if (!Ctor) return null;
  return new Ctor();
}

function getNativeAudioApi(): NativeAudioApi | null {
  if (Platform.OS === "web") return null;
  if (nativeAudioApiCache !== undefined) return nativeAudioApiCache;
  try {
    nativeAudioApiCache = require("expo-audio") as NativeAudioApi;
  } catch {
    nativeAudioApiCache = null;
  }
  return nativeAudioApiCache;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function createPlatformRecordingOptions() {
  const common = {
    extension: NATIVE_RECORDING_OPTIONS.extension,
    sampleRate: NATIVE_RECORDING_OPTIONS.sampleRate,
    numberOfChannels: NATIVE_RECORDING_OPTIONS.numberOfChannels,
    bitRate: NATIVE_RECORDING_OPTIONS.bitRate,
    isMeteringEnabled: NATIVE_RECORDING_OPTIONS.isMeteringEnabled,
  };

  if (Platform.OS === "android") {
    return { ...common, ...NATIVE_RECORDING_OPTIONS.android };
  }
  if (Platform.OS === "ios") {
    return { ...common, ...NATIVE_RECORDING_OPTIONS.ios };
  }
  return { ...common, ...NATIVE_RECORDING_OPTIONS.web };
}

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

async function waitForPlayerToLoad(player: NativeAudioPlayer, timeoutMs = 2000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (player.isLoaded) return true;
    await delay(40);
  }
  return false;
}

async function waitForPlaybackToEnd(
  player: NativeAudioPlayer,
  timeoutMs = 4000,
) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (!player.playing && player.currentTime > 0) return;
    await delay(40);
  }
}

async function deleteIfPresent(uri: string | null) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {}
}

function writeWavFile(
  samples: Int16Array<ArrayBuffer>,
  sampleRate: number,
  file: File,
) {
  const dataSize = samples.length * 2;
  const bytes = new Uint8Array(44 + dataSize);
  const view = new DataView(bytes.buffer);

  const writeString = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < samples.length; i += 1) {
    view.setInt16(44 + i * 2, samples[i]!, true);
  }

  if (file.exists) file.delete();
  file.create({ intermediates: true, overwrite: true });
  file.write(bytes);
}

function synthesizeStrummedChord(freqs: number[], duration: number) {
  const totalSamples = Math.max(
    1,
    Math.floor(NATIVE_PREVIEW_SAMPLE_RATE * (duration + 0.35)),
  );
  const out = new Float32Array(totalSamples);
  const attack = Math.floor(NATIVE_PREVIEW_SAMPLE_RATE * 0.015);

  freqs.forEach((freq, index) => {
    if (!Number.isFinite(freq) || freq <= 0) return;
    const startOffset = Math.floor(NATIVE_PREVIEW_SAMPLE_RATE * index * 0.045);
    for (let i = startOffset; i < totalSamples; i += 1) {
      const local = i - startOffset;
      const t = local / NATIVE_PREVIEW_SAMPLE_RATE;
      const envelope =
        local < attack
          ? local / attack
          : Math.exp(-3.8 * t) * Math.max(0, 1 - t / (duration + 0.1));
      if (envelope <= 0.0005) continue;
      const fundamental = Math.sin(2 * Math.PI * freq * t);
      const harmonic2 = 0.28 * Math.sin(2 * Math.PI * freq * 2 * t);
      const harmonic3 = 0.14 * Math.sin(2 * Math.PI * freq * 3 * t);
      out[i] += (fundamental + harmonic2 + harmonic3) * envelope * 0.18;
    }
  });

  const pcm = new Int16Array(totalSamples);
  for (let i = 0; i < totalSamples; i += 1) {
    const sample = Math.max(-1, Math.min(1, out[i] ?? 0));
    pcm[i] = sample * 32767;
  }
  return pcm;
}

async function playNativeFrequencies(freqs: number[], duration: number) {
  const nativeAudio = getNativeAudioApi();
  if (!nativeAudio || freqs.length === 0) return;

  try {
    await nativeAudio.setAudioModeAsync({
      allowsRecording: false,
      allowsBackgroundRecording: false,
      interruptionMode: "mixWithOthers",
      interruptionModeAndroid: "duckOthers",
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    });

    const file =
      nativePreviewFile ??
      new File(Paths.cache, "fretmaster-chord-preview.wav");
    nativePreviewFile = file;
    writeWavFile(synthesizeStrummedChord(freqs, duration), NATIVE_PREVIEW_SAMPLE_RATE, file);

    const player =
      nativePreviewPlayer ??
      nativeAudio.createAudioPlayer(null, {
        updateInterval: 100,
        keepAudioSessionActive: false,
      });
    nativePreviewPlayer = player;
    player.pause();
    player.replace({ uri: file.uri });
    player.volume = 0.85;

    const loaded = await waitForPlayerToLoad(player, 1200);
    if (!loaded) return;
    await player.seekTo(0);
    player.play();
  } catch {}
}

function useWebMicPitch() {
  const [listening, setListening] = useState(false);
  const [pitch, setPitch] = useState<PitchInfo>({
    frequency: null,
    clarity: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const detectorRef = useRef<ReturnType<
    typeof PitchDetector.forFloat32Array
  > | null>(null);
  const bufferRef = useRef<Float32Array<ArrayBuffer> | null>(null);

  const supported = isWebAudioSupported();

  const stop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    detectorRef.current = null;
    bufferRef.current = null;
    setListening(false);
  }, []);

  const start = useCallback(async () => {
    if (!supported) {
      setError(
        "Microphone access isn't available here. Open this in the web preview or a native build.",
      );
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false },
      });
      streamRef.current = stream;
      const ctx = createAudioContext();
      if (!ctx) throw new Error("AudioContext unavailable");
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;
      const buf = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      bufferRef.current = buf;
      const detector = PitchDetector.forFloat32Array(analyser.fftSize);
      detector.minVolumeDecibels = -40;
      detectorRef.current = detector;

      const tick = () => {
        const a = analyserRef.current;
        const b = bufferRef.current;
        const d = detectorRef.current;
        const c = audioCtxRef.current;
        if (!a || !b || !d || !c) return;
        a.getFloatTimeDomainData(b);
        const [freq, clar] = d.findPitch(b, c.sampleRate);
        if (clar > 0.85 && freq > 50 && freq < 2000 && Number.isFinite(freq)) {
          setPitch({ frequency: freq, clarity: clar });
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      setListening(true);
      tick();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message || "Could not access microphone");
      stop();
    }
  }, [stop, supported]);

  useEffect(
    () => () => {
      stop();
    },
    [stop],
  );

  return { pitch, listening, start, stop, error, supported };
}

function useNativeMicPitch() {
  const [listening, setListening] = useState(false);
  const [pitch, setPitch] = useState<PitchInfo>({
    frequency: null,
    clarity: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const nativeAudio = getNativeAudioApi();
  const supported = nativeAudio != null;

  const recorderRef = useRef<NativeAudioRecorder | null>(null);
  const playerRef = useRef<NativeAudioPlayer | null>(null);
  const sampleSubscriptionRef = useRef<{ remove: () => void } | null>(null);
  const activeRef = useRef(false);
  const sampleBufferRef = useRef<number[]>([]);
  const detectorRef = useRef(PitchDetector.forFloat32Array(NATIVE_WINDOW_SIZE));
  const estimatedSampleRateRef = useRef(ASSUMED_SAMPLE_RATE);
  const lastSampleTimestampRef = useRef<number | null>(null);
  const recentDetectionsRef = useRef<Array<{ freq: number; clarity: number }>>(
    [],
  );

  detectorRef.current.minVolumeDecibels = -40;

  const processFrames = useCallback((sample: NativeAudioSample) => {
    const frames = sample.channels?.[0]?.frames ?? [];
    if (!frames.length) return;

    if (
      typeof sample.timestamp === "number" &&
      lastSampleTimestampRef.current != null
    ) {
      const dt = sample.timestamp - lastSampleTimestampRef.current;
      if (dt > 0.001) {
        const inferredRate = frames.length / dt;
        if (inferredRate >= 8000 && inferredRate <= 96000) {
          estimatedSampleRateRef.current =
            estimatedSampleRateRef.current * 0.75 + inferredRate * 0.25;
        }
      }
    }
    if (typeof sample.timestamp === "number") {
      lastSampleTimestampRef.current = sample.timestamp;
    }

    const detector = detectorRef.current;
    const queue = sampleBufferRef.current;
    queue.push(...frames);

    while (queue.length >= NATIVE_WINDOW_SIZE) {
      const slice = queue.slice(0, NATIVE_WINDOW_SIZE);
      const window = Float32Array.from(slice);
      const [freq, clar] = detector.findPitch(
        window,
        estimatedSampleRateRef.current,
      );
      if (clar > 0.85 && freq > 50 && freq < 2000 && Number.isFinite(freq)) {
        const recent = recentDetectionsRef.current;
        recent.push({ freq, clarity: clar });
        if (recent.length > PITCH_SMOOTHING_WINDOW) recent.shift();
        const smoothedFreq = median(recent.map((item) => item.freq));
        const smoothedClarity =
          recent.reduce((sum, item) => sum + item.clarity, 0) / recent.length;
        if (smoothedFreq != null) {
          setPitch({ frequency: smoothedFreq, clarity: smoothedClarity });
        }
      }
      queue.splice(0, NATIVE_HOP_SIZE);
    }
  }, []);

  const ensurePlayer = useCallback(() => {
    if (!nativeAudio) return null;
    if (playerRef.current) return playerRef.current;

    const player = nativeAudio.createAudioPlayer(null, {
      updateInterval: 50,
      keepAudioSessionActive: true,
    });
    player.volume = 0;
    if (player.isAudioSamplingSupported) {
      player.setAudioSamplingEnabled?.(true);
      sampleSubscriptionRef.current = player.addListener(
        AUDIO_SAMPLE_UPDATE,
        (sample) => {
          if (sample.channels?.[0]?.frames?.length) processFrames(sample);
        },
      );
    }
    playerRef.current = player;
    return player;
  }, [nativeAudio, processFrames]);

  const ensureRecorder = useCallback(() => {
    if (!nativeAudio) return null;
    if (recorderRef.current) return recorderRef.current;
    recorderRef.current = new nativeAudio.AudioModule.AudioRecorder(
      createPlatformRecordingOptions(),
    );
    return recorderRef.current;
  }, [nativeAudio]);

  const cleanupNativeAudio = useCallback(async () => {
    activeRef.current = false;
    const recorder = recorderRef.current;
    const player = playerRef.current;

    try {
      if (recorder?.getStatus().isRecording) {
        await recorder.stop();
      }
    } catch {}

    try {
      player?.pause();
    } catch {}

    sampleBufferRef.current = [];
    recentDetectionsRef.current = [];
    lastSampleTimestampRef.current = null;
    estimatedSampleRateRef.current = ASSUMED_SAMPLE_RATE;
    setListening(false);
  }, []);

  const runAnalysisCycle = useCallback(async () => {
    const recorder = ensureRecorder();
    const player = ensurePlayer();
    if (!nativeAudio || !recorder || !player) {
      throw new Error(
        "Native audio support isn't available in this build.",
      );
    }
    if (!player.isAudioSamplingSupported) {
      throw new Error("Audio sampling isn't supported on this device.");
    }

    sampleBufferRef.current = [];
    recentDetectionsRef.current = [];
    lastSampleTimestampRef.current = null;
    estimatedSampleRateRef.current = ASSUMED_SAMPLE_RATE;
    const options = createPlatformRecordingOptions();
    let recordingUri: string | null = null;

    try {
      await recorder.prepareToRecordAsync(options);
      recorder.record({ forDuration: NATIVE_RECORDING_DURATION_MS / 1000 });
      await delay(NATIVE_RECORDING_DURATION_MS + 250);
      if (recorder.getStatus().isRecording) {
        await recorder.stop();
      }

      recordingUri = recorder.uri ?? recorder.getStatus().url;
      if (!recordingUri) {
        throw new Error("Recorded audio file was not created.");
      }

      player.pause();
      player.replace({ uri: recordingUri });
      player.volume = 0;

      const loaded = await waitForPlayerToLoad(player);
      if (!loaded) {
        throw new Error("Recorded audio could not be loaded for analysis.");
      }

      await player.seekTo(0);
      player.play();
      await waitForPlaybackToEnd(
        player,
        NATIVE_RECORDING_DURATION_MS + 2500,
      );
      player.pause();
    } finally {
      await deleteIfPresent(recordingUri);
    }
  }, [ensurePlayer, ensureRecorder, nativeAudio]);

  const start = useCallback(async () => {
    if (activeRef.current) return;
    if (!nativeAudio) {
      setError(
        "Live pitch detection isn't available in this build. Try a build that includes the native audio module.",
      );
      return;
    }

    try {
      setError(null);
      const permission = await nativeAudio.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError("Microphone permission is required for live pitch detection.");
        return;
      }

      await nativeAudio.setAudioModeAsync({
        allowsRecording: true,
        allowsBackgroundRecording: false,
        interruptionMode: "mixWithOthers",
        interruptionModeAndroid: "duckOthers",
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });

      const player = ensurePlayer();
      if (!player?.isAudioSamplingSupported) {
        setError("Audio sampling isn't supported on this device.");
        return;
      }

      activeRef.current = true;
      setListening(true);

      while (activeRef.current) {
        await runAnalysisCycle();
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message || "Could not start live pitch detection.");
      await cleanupNativeAudio();
    }
  }, [cleanupNativeAudio, ensurePlayer, nativeAudio, runAnalysisCycle]);

  const stop = useCallback(async () => {
    await cleanupNativeAudio();
  }, [cleanupNativeAudio]);

  useEffect(() => {
    return () => {
      cleanupNativeAudio().catch(() => {});
      sampleSubscriptionRef.current?.remove();
      sampleSubscriptionRef.current = null;
      playerRef.current?.remove?.();
      recorderRef.current?.remove?.();
      playerRef.current = null;
      recorderRef.current = null;
    };
  }, [cleanupNativeAudio]);

  return {
    pitch,
    listening,
    start,
    stop,
    error,
    supported,
  };
}

export const useMicPitch =
  Platform.OS === "web" ? useWebMicPitch : useNativeMicPitch;

export function playFrequencies(freqs: number[], duration = 1.6) {
  if (Platform.OS !== "web") {
    void playNativeFrequencies(freqs, duration);
    return;
  }
  const ctx = createAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  freqs.forEach((f, i) => {
    if (!Number.isFinite(f) || f <= 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = f;
    const start = now + i * 0.05;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.22, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.1);
  });
  setTimeout(() => ctx.close().catch(() => {}), (duration + 0.5) * 1000);
}
