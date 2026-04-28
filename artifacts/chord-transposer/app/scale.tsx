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
  frequencyToMidi,
  midiToNoteName,
  useMicPitch,
} from "@/lib/audio";

const REFERENCE_MIDI = 60; // C4 — neutral baseline for transpose suggestion
const SAMPLE_LIMIT = 5500; // ms to listen by default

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

  const pulse = useRef(new Animated.Value(0)).current;

  // Pulse animation while listening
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

  // Collect samples while listening
  useEffect(() => {
    if (!listening || !pitch.frequency) return;
    const midi = 12 * Math.log2(pitch.frequency / 440) + 69;
    if (Number.isFinite(midi)) samplesRef.current.push(midi);
  }, [pitch, listening]);

  // Track elapsed time and auto-stop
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

  const finish = () => {
    const samples = samplesRef.current;
    stop();
    if (samples.length < 5) {
      setResult(null);
      return;
    }
    // Trim outliers — sort and take middle 60%
    const sorted = [...samples].sort((a, b) => a - b);
    const lo = Math.floor(sorted.length * 0.2);
    const hi = Math.ceil(sorted.length * 0.8);
    const trimmed = sorted.slice(lo, hi);
    const avg = trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
    const avgMidi = Math.round(avg);
    const delta = avgMidi - REFERENCE_MIDI;
    const suggested = Math.max(-6, Math.min(6, delta));
    setResult({ avgMidi, suggested });
    haptic("success");
  };

  const begin = async () => {
    haptic();
    samplesRef.current = [];
    setResult(null);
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
    : "—";

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const progress = Math.min(1, elapsed / SAMPLE_LIMIT);

  const suggestionText =
    result == null
      ? null
      : result.suggested === 0
      ? "You're right at the reference pitch — no transpose needed."
      : result.suggested > 0
      ? `Transpose up ${result.suggested} semitone${result.suggested === 1 ? "" : "s"} to match your voice.`
      : `Transpose down ${Math.abs(result.suggested)} semitone${result.suggested === -1 ? "" : "s"} to match your voice.`;

  const recommendedHeadline =
    result == null
      ? null
      : `Recommended Transpose: ${
          result.suggested > 0 ? `+${result.suggested}` : `${result.suggested}`
        }`;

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
        {/* Mic visualization */}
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
              ? "Listening…"
              : result
              ? "Result"
              : "Hold a note for a few seconds"}
          </Text>
          <Text style={[styles.liveNote, { color: colors.foreground }]}>
            {listening ? liveNoteName : result ? midiToNoteName(result.avgMidi) : "—"}
          </Text>

          {listening && (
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
          )}
        </View>

        {/* Controls */}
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
              Start singing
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
              Stop & analyze
            </Text>
          </Pressable>
        )}

        {/* Result card */}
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

        {/* How it works */}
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
              Sing or hum a comfortable note. We'll detect your average pitch
              and suggest how to transpose songs to match your voice.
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
              Live pitch detection is temporarily disabled on native Expo builds
              so this screen stays stable.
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
    marginBottom: 12,
  },
  progressTrack: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    marginTop: 8,
  },
  progressFill: { height: "100%" },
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
