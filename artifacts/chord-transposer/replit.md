# FretMaster

Expo Router mobile-first guitar companion app (Expo SDK 54, React Native Web, expo-router v6, TypeScript). Originally a single-screen chord transposer; now a 4-section app.

## Routes

- `app/index.tsx` — **Home** screen with 4 cards.
- `app/tuner.tsx` — **Guitar Tuner**. Mic-based pitch detection (Web Audio API + `pitchy`), Acoustic/Classical mode toggle, big note display, cents meter, standard tuning string reference.
- `app/chord-studio.tsx` — **Chord Studio**. The original chord transposer (parser, transposer, save/library, theme controls). Logic untouched; only the header gained a back button and a `useLocalSearchParams` reader for `initialOffset` so other screens can deep-link a transpose offset.
- `app/learner.tsx` — **Guitar Learner**. SVG chord diagrams for C, G, D, A, E, Am, Em, Dm with browse + practice modes. Tap a chord to play a strum (Web Audio oscillators).
- `app/scale.tsx` — **Know Your Scale**. Records ~5s of mic input, averages pitch (trimmed mean), suggests a transpose offset relative to C4. "Open in Chord Studio" deep-links into the studio with the suggestion pre-applied.

## Audio module (`lib/audio.ts`)

- `useMicPitch()` — platform-branched hook exposing the same `{ pitch, listening, start, stop, error, supported }` interface to screens.
  - **Web** (`useWebMicPitch`): live tracking via `getUserMedia` + `AnalyserNode` + `pitchy.PitchDetector`, ~60 readings/sec.
  - **Native iOS/Android** (`useNativeMicPitch`): record-then-analyze loop using `expo-audio` since the recorder doesn't expose live PCM.
    1. Record ~1.5 s to a file via `useAudioRecorder` (mono, 22050 Hz).
    2. Load the file into a muted `AudioPlayer`, call `setAudioSamplingEnabled(true)`, and play it.
    3. `useAudioSampleListener` collects PCM frames during silent playback.
    4. Analyze the buffer with overlapping `pitchy` windows and emit each detection through `setPitch` so screens that aggregate samples (Scale) get multiple readings per cycle.
    5. Delete the temp file (`expo-file-system` `File.delete()`) and loop while `listening`.
  - Each cycle is ~3 s on native (record + replay). The Tuner UI keeps its existing "Start tuner" button — readings update at the cycle cadence. The Scale UI's 5.5 s sample window naturally captures 1–2 cycles' worth of windowed pitches.
- `playFrequencies(freqs, duration)` — strummed chord playback via Web Audio oscillators. No-op on native.
- Helpers: `frequencyToMidi`, `midiToFreq`, `midiToNoteName`, `centsOff`, `nearestGuitarString`, `GUITAR_STRINGS`.

## Chord library (`lib/chordLibrary.ts`)

8 beginner chord shapes with finger positions. `chordFrequencies(shape)` resolves the per-string MIDI → Hz for playback.

## Components

- `components/ChordDiagram.tsx` — react-native-svg chord diagram (5 frets × 6 strings, open/muted markers, finger numbers).
- `components/ChordOutput.tsx`, `components/StepSlider.tsx`, `components/SaveSongModal.tsx`, `components/LibraryModal.tsx`, `components/ErrorBoundary.tsx` — Chord Studio originals.

## Theming

`hooks/useTheme.tsx` + `hooks/useColors.ts` + `constants/colors.ts`. Light/dark/system preference persisted in AsyncStorage. Used by every screen.

## Pitch detection notes

- Pitch detection threshold: clarity > 0.85, frequency in [50, 2000] Hz, applied on both web and native.
- Scale screen trims the middle 60% of samples before averaging to reduce outliers from breath/silence frames.
- Native audio requires `RECORD_AUDIO` (Android) and `NSMicrophoneUsageDescription` (iOS); both are configured in `app.json` plus the `expo-audio` config plugin with `microphonePermission`.
- Native sample-rate assumption is 44100 Hz (the device output rate the player feeds to the sample listener). If pitch readings on a particular device come back off by a constant ratio, adjust `ASSUMED_SAMPLE_RATE` in `lib/audio.ts`.
- The native loop only works in a **dev build / standalone build** (Expo Go does not include `expo-audio`'s native module). Web preview keeps the live Web Audio path.
