import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  centsOff,
  frequencyToMidi,
  midiToNoteName,
  useMicPitch,
} from "@/lib/audio";

const REFERENCE_MIDI = 60; // C4 neutral baseline for transpose suggestion
const SAMPLE_LIMIT = 7000; // ms to listen by default
const MIN_SAMPLE_COUNT = 2;
const GUIDE_STEPS = [
  {
    icon: "mic" as const,
    title: "Sing one relaxed note",
    copy: "Use a comfortable hum or open vowel instead of pushing for a high note.",
  },
  {
    icon: "activity" as const,
    title: "Hold it steady",
    copy: "The app listens for a few seconds and ignores unstable pitch spikes.",
  },
  {
    icon: "sliders" as const,
    title: "Apply the transpose",
    copy: "Send the result to Chord Studio and shift songs into a more natural key.",
  },
] as const;

const haptic = (type: "light" | "success" = "light") => {
  if (Platform.OS === "web") return;
  if (type === "success") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
};

function describeRange(midi: number) {
  if (midi <= 48) return "Lower";
  if (midi <= 55) return "Low-mid";
  if (midi <= 62) return "Mid";
  if (midi <= 69) return "Upper-mid";
  return "Higher";
}

export default function ScaleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pitch, listening, start, stop, error, supported } = useMicPitch();

  const samplesRef = useRef<number[]>([]);
  const startTimeRef = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{
    avgMidi: number;
    suggested: number;
  } | null>(null);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);

  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (listening) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
    pulse.setValue(0);
    return undefined;
  }, [listening, pulse]);

  useEffect(() => {
    if (!listening || !pitch.frequency) return;
    const midi = 12 * Math.log2(pitch.frequency / 440) + 69;
    if (Number.isFinite(midi)) samplesRef.current.push(midi);
  }, [pitch, listening]);

  useEffect(() => {
    if (!listening) return;
    startTimeRef.current = Date.now();
    setElapsed(0);
    const id = setInterval(() => {
      const t = Date.now() - (startTimeRef.current ?? Date.now());
      setElapsed(t);
      if (t >= SAMPLE_LIMIT) {
        finish();
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening]);

  const finish = async () => {
    const samples = samplesRef.current;
    await stop();
    if (samples.length < MIN_SAMPLE_COUNT) {
      setResult(null);
      setAnalysisMessage(
        "We couldn't lock onto a steady note. Try again with a longer hum in a quiet room.",
      );
      return;
    }
    const sorted = [...samples].sort((a, b) => a - b);
    const trimmed =
      sorted.length < 5
        ? sorted
        : sorted.slice(
            Math.floor(sorted.length * 0.2),
            Math.ceil(sorted.length * 0.8),
          );
    const avg = trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
    const avgMidi = Math.round(avg);
    const delta = avgMidi - REFERENCE_MIDI;
    const suggested = Math.max(-6, Math.min(6, delta));
    setResult({ avgMidi, suggested });
    setAnalysisMessage(null);
    haptic("success");
  };

  const begin = async () => {
    haptic();
    samplesRef.current = [];
    setResult(null);
    setAnalysisMessage(null);
    setElapsed(0);
    await start();
  };

  const openInStudio = () => {
    if (!result) return;
    haptic();
    router.push({
      pathname: "/chord-studio",
      params: { initialOffset: String(result.suggested) },
    });
  };

  const liveNoteName = pitch.frequency
    ? midiToNoteName(frequencyToMidi(pitch.frequency))
    : "-";
  const liveMidi = pitch.frequency ? frequencyToMidi(pitch.frequency) : null;
  const liveCents =
    pitch.frequency && liveMidi != null
      ? Math.round(centsOff(pitch.frequency, liveMidi))
      : null;

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const progress = Math.min(1, elapsed / SAMPLE_LIMIT);
  const remainingSeconds = Math.max(0, Math.ceil((SAMPLE_LIMIT - elapsed) / 1000));

  const suggestionText =
    result == null
      ? null
      : result.suggested === 0
        ? "You're already close to the reference pitch, so no transpose is needed."
        : result.suggested > 0
          ? `Transpose up ${result.suggested} semitone${result.suggested === 1 ? "" : "s"} to match your voice.`
          : `Transpose down ${Math.abs(result.suggested)} semitone${result.suggested === -1 ? "" : "s"} to match your voice.`;

  const recommendedHeadline =
    result == null
      ? null
      : `Recommended Transpose: ${
          result.suggested > 0 ? `+${result.suggested}` : `${result.suggested}`
        }`;

  const detectedRange = result ? describeRange(result.avgMidi) : null;
  const pitchQuality =
    pitch.clarity > 0.95
      ? "Very stable"
      : pitch.clarity > 0.9
        ? "Stable"
        : pitch.clarity > 0.82
          ? "Reading"
          : "Listening";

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
          Find Your Scale
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 20,
          paddingBottom: Math.max(insets.bottom, webBottomInset) + 24,
          gap: 20,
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
          <View
            style={[
              styles.heroBadge,
              { backgroundColor: colors.accent },
            ]}
          >
            <Feather name="radio" size={14} color={colors.accentForeground} />
            <Text
              style={[
                styles.heroBadgeText,
                { color: colors.accentForeground },
              ]}
            >
              Vocal Range Finder
            </Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>
            Find the key that fits your voice
          </Text>
          <Text
            style={[styles.heroCopy, { color: colors.mutedForeground }]}
          >
            Sing one natural note and FretMaster will estimate the transpose
            direction that makes guitar chords sit better in your range.
          </Text>
        </View>

        <View
          style={[
            styles.bigCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius + 4,
            },
          ]}
        >
          <View style={styles.micWrap}>
            <Animated.View
              style={[
                styles.micPulse,
                {
                  backgroundColor: colors.primary,
                  opacity: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.15, 0.4],
                  }),
                  transform: [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.4],
                      }),
                    },
                  ],
                },
              ]}
            />
            <View
              style={[
                styles.micCircle,
                {
                  backgroundColor: listening
                    ? colors.primary
                    : colors.secondary,
                },
              ]}
            >
              <Feather
                name="mic"
                size={36}
                color={
                  listening
                    ? colors.primaryForeground
                    : colors.secondaryForeground
                }
              />
            </View>
          </View>

          <Text style={[styles.liveLabel, { color: colors.mutedForeground }]}>
            {listening
              ? "Listening..."
              : result
                ? "Result"
                : "Hold a note for a few seconds"}
          </Text>
          <Text style={[styles.liveNote, { color: colors.foreground }]}>
            {listening ? liveNoteName : result ? midiToNoteName(result.avgMidi) : "-"}
          </Text>
          <Text
            style={[styles.liveMeta, { color: colors.mutedForeground }]}
          >
            {listening
              ? `${pitchQuality}${liveCents == null ? "" : ` | ${liveCents > 0 ? "+" : ""}${liveCents} cents`}`
              : result
                ? `${detectedRange} voice center`
                : "Best results come from a steady, comfortable pitch"}
          </Text>
          {!listening && analysisMessage && !result && (
            <Text
              style={[
                styles.analysisMessage,
                { color: colors.mutedForeground },
              ]}
            >
              {analysisMessage}
            </Text>
          )}

          {listening && (
            <>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: colors.primary,
                      width: `${progress * 100}%`,
                    },
                  ]}
                />
              </View>
              <Text
                style={[styles.progressLabel, { color: colors.mutedForeground }]}
              >
                {remainingSeconds}s remaining
              </Text>
            </>
          )}
        </View>

        {!listening && (
          <Pressable
            onPress={begin}
            disabled={!supported}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.primary,
                borderRadius: colors.radius,
                opacity: !supported ? 0.4 : pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather name="mic" size={20} color={colors.primaryForeground} />
            <Text
              style={[
                styles.actionText,
                { color: colors.primaryForeground },
              ]}
            >
              Start voice scan
            </Text>
          </Pressable>
        )}
        {listening && (
          <Pressable
            onPress={finish}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.destructive,
                borderRadius: colors.radius,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather
              name="square"
              size={20}
              color={colors.destructiveForeground}
            />
            <Text
              style={[
                styles.actionText,
                { color: colors.destructiveForeground },
              ]}
            >
              Stop and analyze
            </Text>
          </Pressable>
        )}

        {result && !listening && (
          <View
            style={[
              styles.resultCard,
              {
                backgroundColor: colors.accent,
                borderColor: colors.border,
                borderRadius: colors.radius + 2,
              },
            ]}
          >
            <Text
              style={[
                styles.resultLabel,
                { color: colors.accentForeground },
              ]}
            >
              {recommendedHeadline}
            </Text>
            <Text
              style={[
                styles.resultBig,
                { color: colors.accentForeground },
              ]}
            >
              {result.suggested > 0
                ? `+${result.suggested}`
                : `${result.suggested}`}{" "}
              <Text style={styles.resultUnit}>steps</Text>
            </Text>
            <Text
              style={[
                styles.resultText,
                { color: colors.accentForeground, opacity: 0.85 },
              ]}
            >
              {suggestionText}
            </Text>
            <View style={styles.resultStats}>
              <View
                style={[
                  styles.resultStat,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.resultStatLabel,
                    { color: colors.mutedForeground },
                  ]}
                >
                  Detected note
                </Text>
                <Text
                  style={[
                    styles.resultStatValue,
                    { color: colors.foreground },
                  ]}
                >
                  {midiToNoteName(result.avgMidi)}
                </Text>
              </View>
              <View
                style={[
                  styles.resultStat,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.resultStatLabel,
                    { color: colors.mutedForeground },
                  ]}
                >
                  Voice center
                </Text>
                <Text
                  style={[
                    styles.resultStatValue,
                    { color: colors.foreground },
                  ]}
                >
                  {detectedRange}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={openInStudio}
              style={({ pressed }) => [
                styles.openStudioBtn,
                {
                  backgroundColor: colors.foreground,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="music" size={16} color={colors.background} />
              <Text
                style={[
                  styles.openStudioText,
                  { color: colors.background },
                ]}
              >
                Apply in Chord Studio
              </Text>
            </Pressable>
          </View>
        )}

        <View
          style={[
            styles.stepsCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            How it works
          </Text>
          {GUIDE_STEPS.map((step, index) => (
            <View key={step.title} style={styles.stepRow}>
              <View
                style={[
                  styles.stepIcon,
                  { backgroundColor: colors.secondary },
                ]}
              >
                <Feather
                  name={step.icon}
                  size={16}
                  color={colors.secondaryForeground}
                />
              </View>
              <View style={styles.stepBody}>
                <Text
                  style={[styles.stepTitle, { color: colors.foreground }]}
                >
                  {index + 1}. {step.title}
                </Text>
                <Text
                  style={[styles.stepCopy, { color: colors.mutedForeground }]}
                >
                  {step.copy}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View
          style={[
            styles.hintCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <View style={styles.hintRow}>
            <Feather name="info" size={14} color={colors.mutedForeground} />
            <Text
              style={[styles.hintText, { color: colors.mutedForeground }]}
            >
              This tool estimates a practical transpose starting point, not a
              full vocal classification. Test the suggestion in Chord Studio and
              adjust by ear if needed.
            </Text>
          </View>
        </View>

        {!supported && (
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
            <Feather
              name="info"
              size={16}
              color={colors.accentForeground}
            />
            <Text
              style={[styles.warnText, { color: colors.accentForeground }]}
            >
              Live pitch detection is not available in this build. Use a build
              with native audio sampling support to test voice scanning.
            </Text>
          </View>
        )}
        {error && (
          <View
            style={[
              styles.warnCard,
              {
                backgroundColor: colors.destructive + "22",
                borderColor: colors.destructive,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="alert-circle" size={16} color={colors.destructive} />
            <Text style={[styles.warnText, { color: colors.destructive }]}>
              {error}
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
  headerTitle: { fontSize: 17, fontWeight: "700" },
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
    gap: 10,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 32,
    letterSpacing: -0.8,
  },
  heroCopy: {
    fontSize: 14,
    lineHeight: 21,
  },
  bigCard: {
    padding: 28,
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  micWrap: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  micPulse: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  micCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  liveLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  liveNote: {
    fontSize: 64,
    fontWeight: "800",
    letterSpacing: -1.5,
    lineHeight: 72,
    marginTop: 4,
    marginBottom: 4,
  },
  liveMeta: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 12,
  },
  analysisMessage: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 4,
  },
  progressTrack: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    marginTop: 8,
  },
  progressFill: { height: "100%" },
  progressLabel: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "600",
  },
  actionBtn: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  actionText: { fontSize: 16, fontWeight: "700" },
  resultCard: {
    padding: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  resultLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  resultBig: {
    fontSize: 56,
    fontWeight: "800",
    letterSpacing: -1.5,
    lineHeight: 64,
    marginTop: 4,
  },
  resultUnit: { fontSize: 18, fontWeight: "600" },
  resultText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  resultStats: {
    width: "100%",
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  resultStat: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 12,
  },
  resultStatLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  resultStatValue: {
    marginTop: 6,
    fontSize: 17,
    fontWeight: "800",
  },
  openStudioBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    paddingHorizontal: 24,
    alignSelf: "stretch",
  },
  openStudioText: { fontSize: 14, fontWeight: "700" },
  stepsCard: {
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  stepRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBody: {
    flex: 1,
    gap: 4,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 18,
  },
  stepCopy: {
    fontSize: 13,
    lineHeight: 18,
  },
  hintCard: {
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hintRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  warnCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    alignItems: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
  },
  warnText: { flex: 1, fontSize: 13, lineHeight: 18 },
});
