import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useState } from "react";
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
  CATEGORY_META,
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

export default function LearnerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [mode, setMode] = useState<ViewMode>("browse");
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);

  const filteredChords = useMemo(
    () =>
      filter === "all"
        ? LEARNER_CHORDS
        : LEARNER_CHORDS.filter((c) => c.category === filter),
    [filter],
  );

  useEffect(() => {
    setPracticeIndex(0);
  }, [filter]);

  const safeIndex =
    filteredChords.length === 0
      ? 0
      : Math.min(practiceIndex, filteredChords.length - 1);
  const practiceChord = filteredChords[safeIndex];

  const playChord = (name: string, freqs: number[]) => {
    haptic();
    setLastPlayed(name);
    playFrequencies(freqs);
    setTimeout(() => setLastPlayed((current) => (current === name ? null : current)), 1200);
  };

  const next = () => {
    if (filteredChords.length === 0) return;
    haptic();
    setPracticeIndex((i) => (i + 1) % filteredChords.length);
  };

  const prev = () => {
    if (filteredChords.length === 0) return;
    haptic();
    setPracticeIndex((i) => (i - 1 + filteredChords.length) % filteredChords.length);
  };

  const activeCategoryMeta = CATEGORY_META.find((item) => item.value === filter);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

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
          padding: 18,
          paddingBottom: Math.max(insets.bottom, webBottomInset) + 24,
          gap: 18,
        }}
      >
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius + 8,
            },
          ]}
        >
          <View style={styles.heroTopRow}>
            <Text style={[styles.heroEyebrow, { color: colors.mutedForeground }]}>
              FretMaster Library
            </Text>
            <View
              style={[
                styles.heroBadge,
                { backgroundColor: colors.accent },
              ]}
            >
              <Text style={[styles.heroBadgeText, { color: colors.accentForeground }]}>
                {filter === "all" ? "All" : activeCategoryMeta?.label}
              </Text>
            </View>
          </View>

          <Text style={[styles.heroTitle, { color: colors.foreground }]}>
            Build cleaner shapes, faster changes, better memory.
          </Text>
          <Text style={[styles.heroCopy, { color: colors.mutedForeground }]}>
            Tap any chord to hear it. Switch to practice mode when you want one
            shape at a time.
          </Text>

          <View style={styles.heroStats}>
            <View
              style={[
                styles.heroStat,
                {
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>
                Chords
              </Text>
              <Text style={[styles.heroStatValue, { color: colors.foreground }]}>
                {filteredChords.length}
              </Text>
            </View>
            <View
              style={[
                styles.heroStat,
                {
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>
                Mode
              </Text>
              <Text style={[styles.heroStatValue, { color: colors.foreground }]}>
                {mode === "browse" ? "Browse" : "Practice"}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.segment,
            { backgroundColor: colors.secondary, borderRadius: colors.radius },
          ]}
        >
          {(
            [
              { v: "browse", label: "Browse" },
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {CATEGORY_META.map((category) => {
            const active = filter === category.value;
            const palette =
              colors.scheme === "dark" ? category.dark : category.light;

            return (
              <Pressable
                key={category.value}
                onPress={() => {
                  haptic();
                  setFilter(category.value);
                }}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: active ? palette.fg : palette.bg,
                    borderColor: active ? palette.fg : "transparent",
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: active ? palette.bg : palette.fg,
                      fontWeight: active ? "800" : "600",
                    },
                  ]}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {mode === "browse" ? (
          <View style={styles.grid}>
            {filteredChords.map((chord) => {
              const freqs = chordFrequencies(chord);
              const isPlaying = lastPlayed === chord.name;
              const meta = CATEGORY_META.find((m) => m.value === chord.category);
              const palette = colors.scheme === "dark" ? meta?.dark : meta?.light;

              return (
                <Pressable
                  key={chord.name}
                  onPress={() => playChord(chord.name, freqs)}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: isPlaying ? colors.primary : colors.border,
                      borderRadius: colors.radius + 4,
                      transform: [{ scale: pressed ? 0.975 : 1 }],
                    },
                  ]}
                >
                  <View style={styles.cardTopRow}>
                    <View>
                      <Text style={[styles.chordName, { color: colors.foreground }]}>
                        {chord.name}
                      </Text>
                      <Text
                        style={[
                          styles.cardSubtle,
                          { color: colors.mutedForeground },
                        ]}
                      >
                        Tap to hear
                      </Text>
                    </View>
                    {meta && (
                      <View
                        style={[
                          styles.categoryPill,
                          { backgroundColor: palette?.bg ?? colors.secondary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryPillText,
                            { color: palette?.fg ?? colors.mutedForeground },
                          ]}
                        >
                          {meta.badgeLabel}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.diagramWrap}>
                    <ChordDiagram shape={chord} width={124} height={144} />
                  </View>

                  <Text
                    style={[styles.cardDesc, { color: colors.mutedForeground }]}
                    numberOfLines={3}
                  >
                    {chord.description}
                  </Text>

                  <View
                    style={[
                      styles.playTag,
                      {
                        backgroundColor: isPlaying ? colors.primary : colors.accent,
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
                        styles.playTagText,
                        {
                          color: isPlaying
                            ? colors.primaryForeground
                            : colors.accentForeground,
                        },
                      ]}
                    >
                      {isPlaying ? "Playing" : "Preview"}
                    </Text>
                  </View>
                </Pressable>
              );
            })}

            {filteredChords.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  No chords in this category yet.
                </Text>
              </View>
            )}
          </View>
        ) : !practiceChord ? (
          <View
            style={[
              styles.practiceCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius + 8,
              },
            ]}
          >
            <Text style={[styles.practiceDesc, { color: colors.mutedForeground }]}>
              No chords in this category yet.
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.practiceCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius + 8,
              },
            ]}
          >
            <View style={styles.practiceTopRow}>
              <Text style={[styles.practiceIndex, { color: colors.mutedForeground }]}>
                {safeIndex + 1} / {filteredChords.length}
              </Text>
              {activeCategoryMeta && filter !== "all" && (
                <View
                  style={[
                    styles.categoryPill,
                    {
                      backgroundColor:
                        colors.scheme === "dark"
                          ? activeCategoryMeta.dark.bg
                          : activeCategoryMeta.light.bg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      {
                        color:
                          colors.scheme === "dark"
                            ? activeCategoryMeta.dark.fg
                            : activeCategoryMeta.light.fg,
                      },
                    ]}
                  >
                    {activeCategoryMeta.badgeLabel}
                  </Text>
                </View>
              )}
            </View>

            <Text style={[styles.practiceChordName, { color: colors.foreground }]}>
              {practiceChord.name}
            </Text>

            <View
              style={[
                styles.practiceDiagramShell,
                {
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
            >
              <ChordDiagram shape={practiceChord} width={214} height={238} />
            </View>

            <Text style={[styles.practiceDesc, { color: colors.mutedForeground }]}>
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
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <Feather name="play" size={18} color={colors.primaryForeground} />
              <Text
                style={[
                  styles.bigPlayText,
                  { color: colors.primaryForeground },
                ]}
              >
                Hear chord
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
                    opacity: pressed ? 0.74 : 1,
                  },
                ]}
              >
                <Feather
                  name="chevron-left"
                  size={18}
                  color={colors.secondaryForeground}
                />
                <Text
                  style={[styles.navText, { color: colors.secondaryForeground }]}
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
                    opacity: pressed ? 0.74 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.navText, { color: colors.secondaryForeground }]}
                >
                  Next
                </Text>
                <Feather
                  name="chevron-right"
                  size={18}
                  color={colors.secondaryForeground}
                />
              </Pressable>
            </View>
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
  heroCard: {
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  heroBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  heroCopy: {
    fontSize: 14,
    lineHeight: 20,
  },
  heroStats: {
    flexDirection: "row",
    gap: 10,
  },
  heroStat: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 12,
  },
  heroStatLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  heroStatValue: {
    marginTop: 6,
    fontSize: 17,
    fontWeight: "800",
  },
  segment: { flexDirection: "row", padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: { fontSize: 14 },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 6,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    alignItems: "stretch",
  },
  card: {
    flexBasis: "48%",
    flexGrow: 1,
    maxWidth: "49%",
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  chordName: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  cardSubtle: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600",
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  categoryPillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  diagramWrap: {
    alignItems: "center",
  },
  cardDesc: {
    fontSize: 12,
    lineHeight: 17,
    minHeight: 48,
  },
  playTag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  playTagText: {
    fontSize: 11,
    fontWeight: "700",
  },
  emptyState: {
    width: "100%",
    paddingVertical: 34,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
  },
  practiceCard: {
    padding: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    gap: 14,
  },
  practiceTopRow: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  practiceIndex: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  practiceChordName: {
    fontSize: 40,
    fontWeight: "900",
    letterSpacing: -0.8,
  },
  practiceDiagramShell: {
    width: "100%",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  practiceDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    paddingHorizontal: 10,
  },
  bigPlay: {
    height: 52,
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  bigPlayText: {
    fontSize: 15,
    fontWeight: "700",
  },
  practiceNav: {
    alignSelf: "stretch",
    flexDirection: "row",
    gap: 10,
  },
  navBtn: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  navText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
