import { GUITAR_STRINGS, nearestGuitarString } from "@/lib/audio";

export type TunerStatus = "listening" | "low" | "high" | "in-tune";
export type TunerMode = "auto" | "manual";

export type LockedString = (typeof GUITAR_STRINGS)[number];

export function clampCents(cents: number) {
  return Math.max(-50, Math.min(50, cents));
}

export function getTunerStatus(cents: number | null): TunerStatus {
  if (cents == null) return "listening";
  if (Math.abs(cents) <= 3) return "in-tune";
  return cents < 0 ? "low" : "high";
}

export function getStatusText(status: TunerStatus) {
  switch (status) {
    case "in-tune":
      return "In Tune";
    case "low":
      return "Too Low";
    case "high":
      return "Too High";
    default:
      return "Listening...";
  }
}

export function getColorBand(cents: number | null) {
  if (cents == null) return "idle" as const;
  const abs = Math.abs(cents);
  if (abs <= 3) return "perfect" as const;
  if (abs <= 10) return "close" as const;
  return "far" as const;
}

export function resolveNearestString(freq: number) {
  return nearestGuitarString(freq);
}

export function resolveStringByName(name: string | null) {
  if (!name) return null;
  return GUITAR_STRINGS.find((string) => string.name === name) ?? null;
}

export function getBandValue(
  band: ReturnType<typeof getColorBand> | "idle",
) {
  switch (band) {
    case "perfect":
      return 1;
    case "close":
      return 0.55;
    default:
      return 0;
  }
}
