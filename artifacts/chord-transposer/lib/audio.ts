import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { PitchDetector } from "pitchy";

export type PitchInfo = {
  frequency: number | null;
  clarity: number;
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
        "Microphone access isn't available here. Open this in the web preview or a development build.",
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
  const [pitch] = useState<PitchInfo>({
    frequency: null,
    clarity: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setListening(false);
    setError(
      "Microphone pitch detection is temporarily disabled on native Expo builds to avoid runtime crashes.",
    );
  }, []);

  const stop = useCallback(async () => {
    setListening(false);
  }, []);

  return {
    pitch,
    listening,
    start,
    stop,
    error,
    supported: false,
  };
}

export const useMicPitch =
  Platform.OS === "web" ? useWebMicPitch : useNativeMicPitch;

export function playFrequencies(freqs: number[], duration = 1.6) {
  if (Platform.OS !== "web") return;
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
