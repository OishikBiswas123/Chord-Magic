import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChordDiagram } from "@/components/ChordDiagram";
import { useColors } from "@/hooks/useColors";
import { playFrequencies } from "@/lib/audio";
import {
  ChordCategory,
  chordFrequencies,
  LEARNER_CHORDS,
} from "@/lib/chordLibrary";

const haptic = () => {
  if (Platform.OS === "web") return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

type ViewMode = "browse" | "practice";
type CategoryFilter = "all" | ChordCategory;

const CATEGORY_FILTERS: { v: CategoryFilter; label: string }[] = [
  { v: "all", label: "All" },
  { v: "basic", label: "Basic" },
  { v: "minor", label: "Minor" },
];

export default function LearnerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [mode, setMode] = useState<ViewMode>("browse");
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);

  const visibleChords = useMemo(
    () =>
      filter === "all"
        ? LEARNER_CHORDS
        : LEARNER_CHORDS.filter((c) => c.category === filter),
    [filter],
  );

  const playChord = (name: string, freqs: number[]) => {
    haptic();
    setLastPlayed(name);
    playFrequencies(freqs);
    setTimeout(() => setLastPlayed((c) => (c === name ? null : c)), 1200);
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const practiceChord = LEARNER_CHORDS[practiceIndex]!;

  const next = () => {
    haptic();
    setPracticeIndex((i) => (i + 1) % LEARNER_CHORDS.length);
  };
  const prev = () => {
    haptic();
    setPracticeIndex(
      (i) => (i - 1 + LEARNER_CHORDS.length) % LEARNER_CHORDS.length,
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={colors.scheme === "dark" ? "light" : "dark"} />
      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.border,
            paddingTop: Math.max(insets.top, webTopInset) + 8,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: colors.secondary, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather
            name="chevron-left"
            size={22}
            color={colors.secondaryForeground}
          />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Learn Chords
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, webBottomInset) + 24,
          gap: 16,
        }}
      >
        <View
          style={[
            styles.segment,
            { backgroundColor: colors.secondary, borderRadius: colors.radius },
          ]}
        >
          {(
            [
              { v: "browse", label: "All chords" },
              { v: "practice", label: "Practice" },
            ] as const
          ).map((opt) => {
            const active = mode === opt.v;
            return (
              <Pressable
                key={opt.v}
                onPress={() => {
                  haptic();
                  setMode(opt.v);
                }}
                style={({ pressed }) => [
                  styles.segmentItem,
                  {
                    backgroundColor: active ? colors.card : "transparent",
                    borderRadius: colors.radius - 2,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active
                        ? colors.foreground
                        : colors.mutedForeground,
                      fontWeight: active ? "700" : "500",
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {mode === "browse" && (
          <View style={styles.chipRow}>
            {CATEGORY_FILTERS.map((c) => {
              const active = filter === c.v;
              return (
                <Pressable
                  key={c.v}
                  onPress={() => {
                    haptic();
                    setFilter(c.v);
                  }}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: active
                        ? colors.foreground
                        : colors.secondary,
                      borderRadius: 999,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: active
                          ? colors.background
                          : colors.secondaryForeground,
                        fontWeight: active ? "700" : "600",
                      },
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {mode === "browse" ? (
          <View style={styles.grid}>
            {visibleChords.map((chord) => {
              const freqs = chordFrequencies(chord);
              const isPlaying = lastPlayed === chord.name;
              return (
                <Pressable
                  key={chord.name}
                  onPress={() => playChord(chord.name, freqs)}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: isPlaying ? colors.primary : colors.border,
                      borderRadius: colors.radius + 2,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <Text
                      style={[styles.chordName, { color: colors.foreground }]}
                    >
                      {chord.name}
                    </Text>
                    <View
                      style={[
                        styles.categoryDot,
                        {
                          backgroundColor:
                            chord.category === "minor"
                              ? colors.scheme === "dark"
                                ? "#3f1d1d"
                                : "#fff1f2"
                              : colors.scheme === "dark"
                              ? "#1e293b"
                              : "#ecfeff",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          {
                            color:
                              chord.category === "minor"
                                ? colors.scheme === "dark"
                                  ? "#fda4af"
                                  : "#be123c"
                                : colors.scheme === "dark"
                                ? "#67e8f9"
                                : "#0e7490",
                          },
                        ]}
                      >
                        {chord.category === "minor" ? "Minor" : "Basic"}
                      </Text>
                    </View>
                  </View>
                  <ChordDiagram shape={chord} width={120} height={140} />
                  <Text
                    style={[
                      styles.cardDesc,
                      { color: colors.mutedForeground },
                    ]}
                    numberOfLines={2}
                  >
                    {chord.description}
                  </Text>
                  <View
                    style={[
                      styles.playPill,
                      {
                        backgroundColor: isPlaying
                          ? colors.primary
                          : colors.accent,
                      },
                    ]}
                  >
                    <Feather
                      name={isPlaying ? "volume-2" : "play"}
                      size={12}
                      color={
                        isPlaying
                          ? colors.primaryForeground
                          : colors.accentForeground
                      }
                    />
                    <Text
                      style={[
                        styles.playPillText,
                        {
                          color: isPlaying
                            ? colors.primaryForeground
                            : colors.accentForeground,
                        },
                      ]}
                    >
                      {isPlaying ? "Playing" : "Play"}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
            {visibleChords.length === 0 && (
              <View style={styles.emptyState}>
                <Text
                  style={[
                    styles.emptyText,
                    { color: colors.mutedForeground },
                  ]}
                >
                  No chords in this category yet.
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View
            style={[
              styles.practiceCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius + 4,
              },
            ]}
          >
            <Text
              style={[
                styles.practiceLabel,
                { color: colors.mutedForeground },
              ]}
            >
              {practiceIndex + 1} / {LEARNER_CHORDS.length}
            </Text>
            <ChordDiagram shape={practiceChord} width={200} height={230} />
            <Text
              style={[
                styles.practiceDesc,
                { color: colors.mutedForeground },
              ]}
            >
              {practiceChord.description}
            </Text>
            <Pressable
              onPress={() =>
                playChord(practiceChord.name, chordFrequencies(practiceChord))
              }
              style={({ pressed }) => [
                styles.bigPlay,
                {
                  backgroundColor: colors.primary,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="play" size={20} color={colors.primaryForeground} />
              <Text
                style={[
                  styles.bigPlayText,
                  { color: colors.primaryForeground },
                ]}
              >
                Hear this chord
              </Text>
            </Pressable>
            <View style={styles.practiceNav}>
              <Pressable
                onPress={prev}
                style={({ pressed }) => [
                  styles.navBtn,
                  {
                    backgroundColor: colors.secondary,
                    borderRadius: colors.radius,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather
                  name="chevron-left"
                  size={20}
                  color={colors.secondaryForeground}
                />
                <Text
                  style={[
                    styles.navText,
                    { color: colors.secondaryForeground },
                  ]}
                >
                  Prev
                </Text>
              </Pressable>
              <Pressable
                onPress={next}
                style={({ pressed }) => [
                  styles.navBtn,
                  {
                    backgroundColor: colors.secondary,
                    borderRadius: colors.radius,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.navText,
                    { color: colors.secondaryForeground },
                  ]}
                >
                  Next
                </Text>
                <Feather
                  name="chevron-right"
                  size={20}
                  color={colors.secondaryForeground}
                />
              </Pressable>
            </View>
          </View>
        )}

        {Platform.OS !== "web" && (
          <View
            style={[
              styles.warnCard,
              {
                backgroundColor: colors.accent,
                borderColor: colors.border,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="info" size={16} color={colors.accentForeground} />
            <Text
              style={[styles.warnText, { color: colors.accentForeground }]}
            >
              Chord playback works in the web preview.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  segment: { flexDirection: "row", padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: { fontSize: 14 },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: 13,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    width: "48.5%",
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardHeaderRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  chordName: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  categoryDot: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  cardDesc: {
    fontSize: 11,
    textAlign: "center",
    lineHeight: 14,
    minHeight: 28,
  },
  playPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  playPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  emptyState: {
    width: "100%",
    paddingVertical: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
  },
  practiceCard: {
    padding: 24,
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  practiceLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  practiceDesc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  bigPlay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    paddingHorizontal: 24,
    alignSelf: "stretch",
  },
  bigPlayText: { fontSize: 15, fontWeight: "700" },
  practiceNav: {
    flexDirection: "row",
    gap: 10,
    alignSelf: "stretch",
  },
  navBtn: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  navText: { fontSize: 14, fontWeight: "600" },
  warnCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    alignItems: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
  },
  warnText: { flex: 1, fontSize: 13, lineHeight: 18 },
});
