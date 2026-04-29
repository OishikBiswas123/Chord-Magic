import { ChordShape } from "@/components/ChordDiagram";
import { GUITAR_STRINGS, midiToFreq } from "@/lib/audio";

export type ChordCategory =
  | "basic"
  | "minor"
  | "barre"
  | "dominant7"
  | "major7"
  | "minor7"
  | "suspended"
  | "add9"
  | "augmented"
  | "diminished";

export type LearnerChord = ChordShape & {
  description: string;
  category: ChordCategory;
};

export type CategoryMeta = {
  value: ChordCategory | "all";
  label: string;
  badgeLabel: string;
  light: { bg: string; fg: string };
  dark: { bg: string; fg: string };
};

export const CATEGORY_META: CategoryMeta[] = [
  {
    value: "all",
    label: "All",
    badgeLabel: "",
    light: { bg: "#f1f5f9", fg: "#334155" },
    dark: { bg: "#1e293b", fg: "#cbd5e1" },
  },
  {
    value: "basic",
    label: "Basic",
    badgeLabel: "Basic",
    light: { bg: "#ecfeff", fg: "#0e7490" },
    dark: { bg: "#0e2a3a", fg: "#67e8f9" },
  },
  {
    value: "minor",
    label: "Minor",
    badgeLabel: "Minor",
    light: { bg: "#fff1f2", fg: "#be123c" },
    dark: { bg: "#3f1d1d", fg: "#fda4af" },
  },
  {
    value: "barre",
    label: "Barre",
    badgeLabel: "Barre",
    light: { bg: "#f5f3ff", fg: "#6d28d9" },
    dark: { bg: "#2a1a4d", fg: "#c4b5fd" },
  },
  {
    value: "dominant7",
    label: "7th",
    badgeLabel: "Dom 7",
    light: { bg: "#fffbeb", fg: "#b45309" },
    dark: { bg: "#3a2a08", fg: "#fcd34d" },
  },
  {
    value: "major7",
    label: "Maj 7",
    badgeLabel: "Maj 7",
    light: { bg: "#ecfdf5", fg: "#047857" },
    dark: { bg: "#0e2e23", fg: "#6ee7b7" },
  },
  {
    value: "minor7",
    label: "Min 7",
    badgeLabel: "Min 7",
    light: { bg: "#fdf4ff", fg: "#a21caf" },
    dark: { bg: "#3a1240", fg: "#f0abfc" },
  },
  {
    value: "suspended",
    label: "Sus",
    badgeLabel: "Sus",
    light: { bg: "#eff6ff", fg: "#1d4ed8" },
    dark: { bg: "#0f1d3a", fg: "#93c5fd" },
  },
  {
    value: "add9",
    label: "Add 9",
    badgeLabel: "Add 9",
    light: { bg: "#fdf2f8", fg: "#be185d" },
    dark: { bg: "#3a1224", fg: "#f9a8d4" },
  },
  {
    value: "augmented",
    label: "Aug",
    badgeLabel: "Aug",
    light: { bg: "#fff7ed", fg: "#c2410c" },
    dark: { bg: "#3a1d08", fg: "#fdba74" },
  },
  {
    value: "diminished",
    label: "Dim",
    badgeLabel: "Dim",
    light: { bg: "#f1f5f9", fg: "#475569" },
    dark: { bg: "#1e293b", fg: "#94a3b8" },
  },
];

/**
 * Returns the frequency of each played string for the given chord shape.
 * Muted strings (-1) are skipped. Open strings use the open-string MIDI value.
 * Frets are absolute (not relative to baseFret).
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
  // ─────────── BASIC (open major chords + slash voicings) ───────────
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
    name: "F (mini)",
    frets: [-1, -1, 3, 2, 1, 1],
    fingers: [0, 0, 3, 2, 1, 1],
    description: "Compact F. Mute the low strings for a clean grip.",
    category: "basic",
  },
  {
    name: "C/G",
    frets: [3, 3, 2, 0, 1, 0],
    fingers: [3, 4, 2, 0, 1, 0],
    description: "C with a low G in the bass. Used by Beatles, Coldplay.",
    category: "basic",
  },
  {
    name: "G/B",
    frets: [-1, 2, 0, 0, 3, 3],
    fingers: [0, 1, 0, 0, 3, 4],
    description: "Inverted G. Walks beautifully between Am and C.",
    category: "basic",
  },
  {
    name: "D/F#",
    frets: [2, -1, 0, 2, 3, 2],
    fingers: [2, 0, 0, 1, 4, 3],
    description: "Inverted D with low F# bass. Common in country and pop.",
    category: "basic",
  },

  // ─────────── MINOR (open + barre voicings) ───────────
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
  {
    name: "Fm",
    frets: [1, 3, 3, 1, 1, 1],
    fingers: [1, 3, 4, 1, 1, 1],
    description: "E-shape minor barre at the 1st fret. Tense and somber.",
    category: "minor",
  },
  {
    name: "F#m",
    frets: [2, 4, 4, 2, 2, 2],
    fingers: [1, 3, 4, 1, 1, 1],
    description: "E-shape minor barre at the 2nd fret.",
    category: "minor",
  },
  {
    name: "Gm",
    frets: [3, 5, 5, 3, 3, 3],
    fingers: [1, 3, 4, 1, 1, 1],
    baseFret: 3,
    description: "E-shape minor barre at the 3rd fret. Brooding and full.",
    category: "minor",
  },
  {
    name: "G#m",
    frets: [4, 6, 6, 4, 4, 4],
    fingers: [1, 3, 4, 1, 1, 1],
    baseFret: 4,
    description: "E-shape minor barre at the 4th fret.",
    category: "minor",
  },
  {
    name: "Bm",
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: [0, 1, 3, 4, 2, 1],
    description: "A-shape minor barre at the 2nd fret. Dark and rich.",
    category: "minor",
  },
  {
    name: "Cm",
    frets: [-1, 3, 5, 5, 4, 3],
    fingers: [0, 1, 3, 4, 2, 1],
    baseFret: 3,
    description: "A-shape minor barre at the 3rd fret.",
    category: "minor",
  },
  {
    name: "C#m",
    frets: [-1, 4, 6, 6, 5, 4],
    fingers: [0, 1, 3, 4, 2, 1],
    baseFret: 4,
    description: "A-shape minor barre at the 4th fret.",
    category: "minor",
  },
  {
    name: "Ebm",
    frets: [-1, 6, 8, 8, 7, 6],
    fingers: [0, 1, 3, 4, 2, 1],
    baseFret: 6,
    description: "A-shape minor barre at the 6th fret.",
    category: "minor",
  },

  // ─────────── BARRE (movable major shapes) ───────────
  {
    name: "F",
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    description: "Full E-shape barre at the 1st fret. A rite of passage.",
    category: "barre",
  },
  {
    name: "F#",
    frets: [2, 4, 4, 3, 2, 2],
    fingers: [1, 3, 4, 2, 1, 1],
    description: "E-shape major barre at the 2nd fret.",
    category: "barre",
  },
  {
    name: "G (barre)",
    frets: [3, 5, 5, 4, 3, 3],
    fingers: [1, 3, 4, 2, 1, 1],
    baseFret: 3,
    description: "E-shape barre slid up to the 3rd fret.",
    category: "barre",
  },
  {
    name: "Ab",
    frets: [4, 6, 6, 5, 4, 4],
    fingers: [1, 3, 4, 2, 1, 1],
    baseFret: 4,
    description: "E-shape major barre at the 4th fret.",
    category: "barre",
  },
  {
    name: "A (barre)",
    frets: [5, 7, 7, 6, 5, 5],
    fingers: [1, 3, 4, 2, 1, 1],
    baseFret: 5,
    description: "E-shape barre at the 5th fret. Punchy rock voicing.",
    category: "barre",
  },
  {
    name: "Bb",
    frets: [-1, 1, 3, 3, 3, 1],
    fingers: [0, 1, 2, 3, 4, 1],
    description: "A-shape barre at the 1st fret. Common in jazz and pop.",
    category: "barre",
  },
  {
    name: "B",
    frets: [-1, 2, 4, 4, 4, 2],
    fingers: [0, 1, 2, 3, 4, 1],
    description: "A-shape barre at the 2nd fret. Bright and powerful.",
    category: "barre",
  },
  {
    name: "C (barre)",
    frets: [-1, 3, 5, 5, 5, 3],
    fingers: [0, 1, 2, 3, 4, 1],
    baseFret: 3,
    description: "A-shape barre at the 3rd fret. Punchy and full.",
    category: "barre",
  },
  {
    name: "C#",
    frets: [-1, 4, 6, 6, 6, 4],
    fingers: [0, 1, 2, 3, 4, 1],
    baseFret: 4,
    description: "A-shape major barre at the 4th fret.",
    category: "barre",
  },
  {
    name: "D (barre)",
    frets: [-1, 5, 7, 7, 7, 5],
    fingers: [0, 1, 2, 3, 4, 1],
    baseFret: 5,
    description: "A-shape barre at the 5th fret. Big, ringing voicing.",
    category: "barre",
  },
  {
    name: "Eb",
    frets: [-1, 6, 8, 8, 8, 6],
    fingers: [0, 1, 2, 3, 4, 1],
    baseFret: 6,
    description: "A-shape major barre at the 6th fret.",
    category: "barre",
  },

  // ─────────── DOMINANT 7TH ───────────
  {
    name: "A7",
    frets: [-1, 0, 2, 0, 2, 0],
    fingers: [0, 0, 2, 0, 3, 0],
    description: "Bluesy and unresolved. Pulls strongly toward D.",
    category: "dominant7",
  },
  {
    name: "B7",
    frets: [-1, 2, 1, 2, 0, 2],
    fingers: [0, 2, 1, 3, 0, 4],
    description: "Classic blues turnaround chord. Resolves to E.",
    category: "dominant7",
  },
  {
    name: "C7",
    frets: [-1, 3, 2, 3, 1, 0],
    fingers: [0, 3, 2, 4, 1, 0],
    description: "Adds a hint of tension to plain C. Loved in jazz.",
    category: "dominant7",
  },
  {
    name: "D7",
    frets: [-1, -1, 0, 2, 1, 2],
    fingers: [0, 0, 0, 2, 1, 3],
    description: "Tight and bright. Resolves naturally back to G.",
    category: "dominant7",
  },
  {
    name: "E7",
    frets: [0, 2, 0, 1, 0, 0],
    fingers: [0, 2, 0, 1, 0, 0],
    description: "One finger lift from E — instant blues vibe.",
    category: "dominant7",
  },
  {
    name: "F7",
    frets: [1, 3, 1, 2, 1, 1],
    fingers: [1, 3, 1, 2, 1, 1],
    description: "E7-shape barre at the 1st fret. Bluesy bite.",
    category: "dominant7",
  },
  {
    name: "F#7",
    frets: [2, 4, 2, 3, 2, 2],
    fingers: [1, 3, 1, 2, 1, 1],
    description: "E7-shape barre at the 2nd fret.",
    category: "dominant7",
  },
  {
    name: "G7",
    frets: [3, 2, 0, 0, 0, 1],
    fingers: [3, 2, 0, 0, 0, 1],
    description: "Country and bluegrass favorite. Pulls toward C.",
    category: "dominant7",
  },
  {
    name: "Bb7",
    frets: [-1, 1, 3, 1, 3, 1],
    fingers: [0, 1, 3, 1, 4, 1],
    description: "A7-shape barre at the 1st fret. Smoky jazz color.",
    category: "dominant7",
  },
  {
    name: "Eb7",
    frets: [-1, -1, 1, 3, 2, 3],
    fingers: [0, 0, 1, 3, 2, 4],
    description: "Compact dominant 7th in flat keys.",
    category: "dominant7",
  },

  // ─────────── MAJOR 7TH ───────────
  {
    name: "Amaj7",
    frets: [-1, 0, 2, 1, 2, 0],
    fingers: [0, 0, 2, 1, 3, 0],
    description: "Dreamy, jazzy major. Soft and floating.",
    category: "major7",
  },
  {
    name: "Bmaj7",
    frets: [-1, 2, 4, 3, 4, 2],
    fingers: [0, 1, 3, 2, 4, 1],
    description: "A-shape maj7 barre at the 2nd fret.",
    category: "major7",
  },
  {
    name: "Cmaj7",
    frets: [-1, 3, 2, 0, 0, 0],
    fingers: [0, 3, 2, 0, 0, 0],
    description: "Lift the index off C — instantly cinematic.",
    category: "major7",
  },
  {
    name: "Dmaj7",
    frets: [-1, -1, 0, 2, 2, 2],
    fingers: [0, 0, 0, 1, 1, 1],
    description: "Lush and bright. Common in bossa nova.",
    category: "major7",
  },
  {
    name: "Emaj7",
    frets: [0, 2, 1, 1, 0, 0],
    fingers: [0, 3, 1, 2, 0, 0],
    description: "Lush, romantic E. The maj7 adds gentle longing.",
    category: "major7",
  },
  {
    name: "Fmaj7",
    frets: [-1, -1, 3, 2, 1, 0],
    fingers: [0, 0, 3, 2, 1, 0],
    description: "F without the painful barre. Smooth and warm.",
    category: "major7",
  },
  {
    name: "Gmaj7",
    frets: [3, -1, 0, 0, 0, 2],
    fingers: [3, 0, 0, 0, 0, 2],
    description: "Open, airy G with a sweet jazzy color.",
    category: "major7",
  },

  // ─────────── MINOR 7TH ───────────
  {
    name: "Am7",
    frets: [-1, 0, 2, 0, 1, 0],
    fingers: [0, 0, 2, 0, 1, 0],
    description: "Softer, mellower Am. Easier too — only two fingers.",
    category: "minor7",
  },
  {
    name: "Bm7",
    frets: [-1, 2, 4, 2, 3, 2],
    fingers: [0, 1, 4, 2, 3, 1],
    description: "Smoky barre voicing. Common in jazz progressions.",
    category: "minor7",
  },
  {
    name: "Cm7",
    frets: [-1, 3, 5, 3, 4, 3],
    fingers: [0, 1, 3, 1, 2, 1],
    baseFret: 3,
    description: "A-shape min7 barre at the 3rd fret.",
    category: "minor7",
  },
  {
    name: "Dm7",
    frets: [-1, -1, 0, 2, 1, 1],
    fingers: [0, 0, 0, 2, 1, 1],
    description: "Smooth and contemplative. Funk and soul staple.",
    category: "minor7",
  },
  {
    name: "Em7",
    frets: [0, 2, 0, 0, 0, 0],
    fingers: [0, 2, 0, 0, 0, 0],
    description: "Just one finger. Hauntingly simple.",
    category: "minor7",
  },
  {
    name: "Fm7",
    frets: [1, 3, 1, 1, 1, 1],
    fingers: [1, 3, 1, 1, 1, 1],
    description: "E-shape min7 barre at the 1st fret.",
    category: "minor7",
  },
  {
    name: "F#m7",
    frets: [2, 4, 2, 2, 2, 2],
    fingers: [1, 3, 1, 1, 1, 1],
    description: "E-shape min7 barre at the 2nd fret.",
    category: "minor7",
  },
  {
    name: "Gm7",
    frets: [3, 5, 3, 3, 3, 3],
    fingers: [1, 3, 1, 1, 1, 1],
    baseFret: 3,
    description: "E-shape min7 barre at the 3rd fret. Smooth and dark.",
    category: "minor7",
  },

  // ─────────── SUSPENDED (sus2 / sus4) ───────────
  {
    name: "Asus2",
    frets: [-1, 0, 2, 2, 0, 0],
    fingers: [0, 0, 1, 2, 0, 0],
    description: "Open, airy A. Neither major nor minor — just suspended.",
    category: "suspended",
  },
  {
    name: "Asus4",
    frets: [-1, 0, 2, 2, 3, 0],
    fingers: [0, 0, 1, 2, 4, 0],
    description: "Builds tension that begs to resolve back to A.",
    category: "suspended",
  },
  {
    name: "Csus2",
    frets: [-1, 3, 0, 0, 1, 3],
    fingers: [0, 3, 0, 0, 1, 4],
    description: "Open Csus2. Bright and shimmering.",
    category: "suspended",
  },
  {
    name: "Csus4",
    frets: [-1, 3, 3, 0, 1, 1],
    fingers: [0, 2, 3, 0, 1, 1],
    description: "Tense, climbing C. Wants to release back to C major.",
    category: "suspended",
  },
  {
    name: "Dsus2",
    frets: [-1, -1, 0, 2, 3, 0],
    fingers: [0, 0, 0, 1, 3, 0],
    description: "Hollow, ringing D. Acoustic singer-songwriter favorite.",
    category: "suspended",
  },
  {
    name: "Dsus4",
    frets: [-1, -1, 0, 2, 3, 3],
    fingers: [0, 0, 0, 1, 2, 3],
    description: "Adds a stretched 4th. Classic build-up chord.",
    category: "suspended",
  },
  {
    name: "Esus4",
    frets: [0, 2, 2, 2, 0, 0],
    fingers: [0, 1, 2, 3, 0, 0],
    description: "Just one extra finger from E. Big and open.",
    category: "suspended",
  },
  {
    name: "Gsus4",
    frets: [3, 3, 0, 0, 1, 3],
    fingers: [2, 3, 0, 0, 1, 4],
    description: "G with a 4th tugging at the heart.",
    category: "suspended",
  },

  // ─────────── ADD 9 ───────────
  {
    name: "Aadd9",
    frets: [-1, 0, 2, 4, 2, 0],
    fingers: [0, 0, 1, 4, 2, 0],
    description: "A with an extra B on top. Floating and chimey.",
    category: "add9",
  },
  {
    name: "Cadd9",
    frets: [-1, 3, 2, 0, 3, 0],
    fingers: [0, 2, 1, 0, 3, 0],
    description: "Sparkly C with a bright top-string accent.",
    category: "add9",
  },
  {
    name: "Dadd9",
    frets: [-1, -1, 0, 2, 3, 0],
    fingers: [0, 0, 0, 1, 2, 0],
    description: "Floaty, dream-pop D. Open high E rings out.",
    category: "add9",
  },
  {
    name: "Eadd9",
    frets: [0, 2, 2, 1, 0, 2],
    fingers: [0, 2, 3, 1, 0, 4],
    description: "E with an extra colorful 9th on top.",
    category: "add9",
  },
  {
    name: "Fadd9",
    frets: [-1, -1, 3, 2, 1, 3],
    fingers: [0, 0, 3, 2, 1, 4],
    description: "F with the 9th singing on top. Soft and pillowy.",
    category: "add9",
  },
  {
    name: "Gadd9",
    frets: [3, 0, 0, 2, 0, 3],
    fingers: [2, 0, 0, 1, 0, 3],
    description: "A-shape G with the open D string singing.",
    category: "add9",
  },

  // ─────────── AUGMENTED (1 - 3 - #5) ───────────
  {
    name: "Aaug",
    frets: [-1, 0, 3, 2, 2, 1],
    fingers: [0, 0, 4, 2, 3, 1],
    description: "Tilted A. The raised 5th creates lift.",
    category: "augmented",
  },
  {
    name: "Caug",
    frets: [-1, 3, 2, 1, 1, 0],
    fingers: [0, 4, 3, 1, 2, 0],
    description: "Eerie, unstable major. Wants to climb upward.",
    category: "augmented",
  },
  {
    name: "Daug",
    frets: [-1, -1, 0, 3, 3, 2],
    fingers: [0, 0, 0, 2, 3, 1],
    description: "Tense, mysterious. Often used as a passing chord.",
    category: "augmented",
  },
  {
    name: "Eaug",
    frets: [0, 3, 2, 1, 1, 0],
    fingers: [0, 4, 3, 1, 2, 0],
    description: "Dramatic and dreamlike. Beatles loved this one.",
    category: "augmented",
  },
  {
    name: "Faug",
    frets: [-1, -1, 3, 2, 2, 1],
    fingers: [0, 0, 4, 2, 3, 1],
    description: "Edgy F. Same shape family as Aaug.",
    category: "augmented",
  },
  {
    name: "Gaug",
    frets: [3, 2, 1, 0, 0, 3],
    fingers: [3, 2, 1, 0, 0, 4],
    description: "Off-kilter G. Resolves beautifully to C.",
    category: "augmented",
  },

  // ─────────── DIMINISHED (1 - ♭3 - ♭5) ───────────
  {
    name: "Adim",
    frets: [-1, 0, 1, 2, 1, -1],
    fingers: [0, 0, 1, 3, 2, 0],
    description: "Tense, unresolved. A favorite in noir film scores.",
    category: "diminished",
  },
  {
    name: "Bdim",
    frets: [-1, 2, 3, 4, 3, -1],
    fingers: [0, 1, 2, 4, 3, 0],
    description: "B diminished. The vii° of C major.",
    category: "diminished",
  },
  {
    name: "Cdim7",
    frets: [-1, 3, 4, 2, 4, 2],
    fingers: [0, 2, 3, 1, 4, 1],
    description: "Symmetrical and slippery. Slides anywhere.",
    category: "diminished",
  },
  {
    name: "Ddim",
    frets: [-1, -1, 0, 1, 0, 1],
    fingers: [0, 0, 0, 2, 0, 1],
    description: "Sparse, unsettling D — only four strings rung.",
    category: "diminished",
  },
  {
    name: "Edim7",
    frets: [0, 1, 2, 0, 2, 0],
    fingers: [0, 1, 3, 0, 2, 0],
    description: "Open dim7 with a hauntingly thin texture.",
    category: "diminished",
  },
  {
    name: "F#dim7",
    frets: [-1, -1, 1, 2, 1, 2],
    fingers: [0, 0, 1, 2, 1, 3],
    description: "Slithers between any two chords. Common passing chord.",
    category: "diminished",
  },
];
