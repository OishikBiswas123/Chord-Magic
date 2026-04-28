import { ChordShape } from "@/components/ChordDiagram";
import { GUITAR_STRINGS, midiToFreq } from "@/lib/audio";

export type ChordCategory = "basic" | "minor";

export type LearnerChord = ChordShape & {
  description: string;
  category: ChordCategory;
};

/**
 * Returns the frequency of each played string for the given chord shape.
 * Muted strings (-1) are skipped. Open strings use the open-string MIDI value.
 */
export function chordFrequencies(shape: ChordShape): number[] {
  const out: number[] = [];
  shape.frets.forEach((fret, i) => {
    if (fret < 0) return;
    const open = GUITAR_STRINGS[i]?.midi;
    if (open == null) return;
    const midi = open + fret;
    out.push(midiToFreq(midi));
  });
  return out;
}

export const LEARNER_CHORDS: LearnerChord[] = [
  {
    name: "C",
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
    description: "Bright, open major. The first chord most players learn.",
    category: "basic",
  },
  {
    name: "G",
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
    description: "Full, ringing major. Anchors countless folk songs.",
    category: "basic",
  },
  {
    name: "D",
    frets: [-1, -1, 0, 2, 3, 2],
    fingers: [0, 0, 0, 1, 3, 2],
    description: "A small, tight triangle on the top three strings.",
    category: "basic",
  },
  {
    name: "A",
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 0, 1, 2, 3, 0],
    description: "Three fingers stacked on the second fret.",
    category: "basic",
  },
  {
    name: "E",
    frets: [0, 2, 2, 1, 0, 0],
    fingers: [0, 2, 3, 1, 0, 0],
    description: "Deep, full sound — every string rings out.",
    category: "basic",
  },
  {
    name: "Am",
    frets: [-1, 0, 2, 2, 1, 0],
    fingers: [0, 0, 2, 3, 1, 0],
    description: "Wistful, melancholic. The minor cousin of A.",
    category: "minor",
  },
  {
    name: "Em",
    frets: [0, 2, 2, 0, 0, 0],
    fingers: [0, 2, 3, 0, 0, 0],
    description: "Easiest minor. Often the very first chord taught.",
    category: "minor",
  },
  {
    name: "Dm",
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
    description: "Soft, pensive minor on the top four strings.",
    category: "minor",
  },
];
