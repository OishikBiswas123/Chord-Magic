import { useEffect, useMemo, useRef, useState } from "react";

import { centsOff, useMicPitch } from "@/lib/audio";
import {
  clampCents,
  getColorBand,
  getStatusText,
  getTunerStatus,
  resolveNearestString,
  resolveStringByName,
  type TunerMode,
} from "@/lib/tuner";

const LOCK_CONFIRM_FRAMES = 3;
const LOST_SIGNAL_TIMEOUT_MS = 900;
const CENTS_SMOOTHING_WINDOW = 5;

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

type UseTunerReadingOptions = {
  mode: TunerMode;
  selectedStringName: string | null;
};

export function useTunerReading({
  mode,
  selectedStringName,
}: UseTunerReadingOptions) {
  const mic = useMicPitch();
  const [lockedName, setLockedName] = useState<string | null>(null);
  const [lastSeenAt, setLastSeenAt] = useState<number | null>(null);
  const candidateRef = useRef<{ name: string; count: number } | null>(null);
  const centsWindowRef = useRef<number[]>([]);
  const lastStableReadingRef = useRef<{
    freq: number;
    cents: number;
    targetName: string;
  } | null>(null);

  useEffect(() => {
    candidateRef.current = null;
    centsWindowRef.current = [];
    lastStableReadingRef.current = null;
    setLockedName(mode === "manual" ? selectedStringName : null);
  }, [mode, selectedStringName]);

  useEffect(() => {
    if (!mic.pitch.frequency) return;

    const autoTarget = resolveNearestString(mic.pitch.frequency);
    const manualTarget =
      mode === "manual" ? resolveStringByName(selectedStringName) : null;
    const target = manualTarget ?? autoTarget;
    const cents = centsOff(mic.pitch.frequency, target.midi);

    if (mode === "auto") {
      const candidate = candidateRef.current;
      if (candidate?.name === target.name) {
        candidate.count += 1;
      } else {
        candidateRef.current = { name: target.name, count: 1 };
      }

      if (
        lockedName == null ||
        candidateRef.current?.name !== lockedName
      ) {
        if ((candidateRef.current?.count ?? 0) >= LOCK_CONFIRM_FRAMES) {
          setLockedName(target.name);
          centsWindowRef.current = [];
        }
      }

      const activeName =
        lockedName && lockedName === target.name ? lockedName : target.name;
      if (activeName !== target.name) return;
    } else {
      setLockedName(target.name);
    }

    const window = centsWindowRef.current;
    window.push(cents);
    if (window.length > CENTS_SMOOTHING_WINDOW) window.shift();

    lastStableReadingRef.current = {
      freq: mic.pitch.frequency,
      cents: average(window),
      targetName: target.name,
    };
    setLastSeenAt(Date.now());
  }, [lockedName, mic.pitch.frequency, mode, selectedStringName]);

  useEffect(() => {
    if (lastSeenAt == null) return;
    const id = setInterval(() => {
      if (Date.now() - lastSeenAt > LOST_SIGNAL_TIMEOUT_MS) {
        centsWindowRef.current = [];
        candidateRef.current = null;
        lastStableReadingRef.current = null;
        setLockedName(mode === "manual" ? selectedStringName : null);
      }
    }, 200);
    return () => clearInterval(id);
  }, [lastSeenAt, mode, selectedStringName]);

  const reading = useMemo(() => {
    if (!lastStableReadingRef.current || !lockedName) return null;

    const target =
      resolveStringByName(lockedName) ??
      resolveNearestString(lastStableReadingRef.current.freq);
    const cents = clampCents(lastStableReadingRef.current.cents);
    const status = getTunerStatus(cents);

    return {
      target,
      frequency: lastStableReadingRef.current.freq,
      cents,
      status,
      statusText: getStatusText(status),
      colorBand: getColorBand(cents),
    };
  }, [lockedName, lastSeenAt]);

  return {
    ...mic,
    reading,
    hasSignal: reading != null,
    activeStringName: lockedName ?? selectedStringName,
  };
}
