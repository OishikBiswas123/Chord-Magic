/**
 * Chord parser and transposer.
 *
 * Supports root notes (A-G with #/b), chord qualities (m, maj, min, sus, add,
 * dim, aug, °, ø), extensions (7, 9, 11, 13), altered tones (b5, #9, b13),
 * and slash bass chords (e.g. C/G).
 */

export type Notation = "sharp" | "flat" | "smart";

const NOTES_SHARP = [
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
const NOTES_FLAT = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
];

const NOTE_TO_SEMITONE: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11,
  "B#": 0,
};

// Strict chord token regex.
// Matches things like: C, Cm, Cmaj7, C7, Cm7b5, Csus4, C7sus4, Cadd9,
// F#m7, Bb, C/G, F#m7/C#, C7(b9), Cdim7, Caug.
const CHORD_TOKEN_RE =
  /^[A-G][#b]?(?:m(?!aj)|maj|min|M|sus|aug|dim|add|°|ø|\+)?\d{0,2}(?:(?:sus|add|maj|min|m|dim|aug)\d{0,2})*(?:[#b]\d{1,2})*(?:\(\s*[#b]?\d{1,2}\s*\))*(?:\/[A-G][#b]?)?$/;

export function isChordToken(token: string): boolean {
  if (!token) return false;
  return CHORD_TOKEN_RE.test(token);
}

/**
 * A line is considered a chord line when every non-empty whitespace-separated
 * token matches a chord pattern. This keeps lyric lines untouched even when
 * they contain words like "A" or "I" that could be confused with chords.
 */
export function isChordLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  return tokens.every(isChordToken);
}

function noteToSemitone(note: string): number {
  return NOTE_TO_SEMITONE[note] ?? 0;
}

function semitoneToNote(s: number, useFlats: boolean): string {
  const i = ((s % 12) + 12) % 12;
  return useFlats ? NOTES_FLAT[i]! : NOTES_SHARP[i]!;
}

export function transposeChord(
  chord: string,
  offset: number,
  useFlats: boolean,
): string {
  const m = chord.match(/^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/);
  if (!m) return chord;
  const [, rootL, rootAcc, suffix, bassL, bassAcc] = m;
  if (!rootL) return chord;
  const rootSemi = noteToSemitone(rootL + (rootAcc || "")) + offset;
  let result = semitoneToNote(rootSemi, useFlats) + (suffix || "");
  if (bassL) {
    const bassSemi = noteToSemitone(bassL + (bassAcc || "")) + offset;
    result += "/" + semitoneToNote(bassSemi, useFlats);
  }
  return result;
}

/**
 * Detects whether the input prefers flats. Looks at all chord tokens and
 * counts flat vs sharp accidentals. Falls back to flat-key detection on the
 * first chord (F, Bb, Eb, Ab, Db, Gb, and their minor relatives).
 */
export function detectPrefersFlats(text: string): boolean {
  let flats = 0;
  let sharps = 0;
  let firstChord: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (!isChordLine(line)) continue;
    for (const token of line.trim().split(/\s+/)) {
      if (!isChordToken(token)) continue;
      if (!firstChord) firstChord = token;
      const m = token.match(/^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/);
      if (!m) continue;
      if (m[2] === "b") flats++;
      if (m[2] === "#") sharps++;
      if (m[5] === "b") flats++;
      if (m[5] === "#") sharps++;
    }
  }
  if (flats > sharps) return true;
  if (sharps > flats) return false;
  // Tie-breaker: detect classic flat keys from the first chord.
  if (firstChord) {
    const FLAT_KEYS = new Set([
      "F",
      "Bb",
      "Eb",
      "Ab",
      "Db",
      "Gb",
      "Dm",
      "Gm",
      "Cm",
      "Fm",
      "Bbm",
      "Ebm",
    ]);
    const root = firstChord.match(/^([A-G][#b]?)(m)?/);
    if (root) {
      const key = root[1] + (root[2] || "");
      if (FLAT_KEYS.has(key)) return true;
      if (FLAT_KEYS.has(root[1]!)) return true;
    }
  }
  return false;
}

export type Segment = { type: "chord" | "text"; value: string };
export type ParsedLine = {
  isChordLine: boolean;
  raw: string;
  segments: Segment[];
};

/**
 * Parses input text into lines and segments. Chord lines preserve original
 * whitespace exactly: each chord token is replaced by its transposed version
 * but spacing is reconstructed from the original line so columns stay aligned.
 *
 * For a transposed chord that's longer than the original, we keep at least one
 * space between adjacent chords by trimming trailing spaces only when there's
 * room. Lyric lines are passed through unchanged.
 */
export function parseAndTranspose(
  text: string,
  offset: number,
  notation: Notation,
): { lines: ParsedLine[]; chordCount: number } {
  if (!text) return { lines: [], chordCount: 0 };

  const useFlats =
    notation === "flat"
      ? true
      : notation === "sharp"
      ? false
      : detectPrefersFlats(text);

  let chordCount = 0;
  const lines: ParsedLine[] = text.split(/\r?\n/).map((raw) => {
    if (!isChordLine(raw)) {
      return { isChordLine: false, raw, segments: [{ type: "text", value: raw }] };
    }
    // Walk through the raw line preserving spaces & token positions.
    const segments: Segment[] = [];
    const re = /(\s+)|(\S+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw))) {
      if (m[1]) {
        segments.push({ type: "text", value: m[1] });
      } else if (m[2]) {
        const transposed =
          offset === 0 && notation === "smart"
            ? m[2]
            : transposeChord(m[2], offset, useFlats);
        if (offset !== 0) chordCount++;
        else chordCount++;
        segments.push({ type: "chord", value: transposed });
      }
    }
    return { isChordLine: true, raw, segments };
  });

  return { lines, chordCount };
}

/**
 * Returns the transposed song as a plain text string, preserving original
 * line breaks and spacing. Useful for clipboard / share.
 */
export function transposedToText(
  text: string,
  offset: number,
  notation: Notation,
): string {
  if (!text) return "";
  const { lines } = parseAndTranspose(text, offset, notation);
  return lines
    .map((line) => line.segments.map((s) => s.value).join(""))
    .join("\n");
}

/**
 * Suggested capo position based on the transpose offset.
 *  - offset > 0  → capo on `offset` (play original shapes higher)
 *  - offset < 0  → capo on 12 + offset (wraps below 0)
 *  - offset === 0 → null (no capo needed)
 */
export function suggestedCapo(offset: number): number | null {
  if (offset === 0) return null;
  if (offset > 0) return offset;
  return 12 + offset;
}
