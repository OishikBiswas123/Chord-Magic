import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line } from "react-native-svg";

import { useTunerReading } from "@/hooks/useTunerReading";
import { GUITAR_STRINGS } from "@/lib/audio";
import {
  getBandValue,
  resolveStringByName,
  type TunerMode,
} from "@/lib/tuner";

const METER_LIMIT = 50;
const ARC_SIZE = 300;
const ARC_CENTER = ARC_SIZE / 2;
const ARC_RADIUS = 112;
const NEEDLE_LENGTH = 100;

function meterAngleFromCents(cents: number) {
  const normalized = Math.max(-1, Math.min(1, cents / METER_LIMIT));
  return normalized * 58;
}

export default function TunerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [mode, setMode] = useState<TunerMode>("auto");
  const [selectedStringName, setSelectedStringName] = useState<string>("E");
  const { reading, error, supported, start, stop, hasSignal, activeStringName } =
    useTunerReading({
      mode,
      selectedStringName,
    });

  const needleAngle = useSharedValue(0);
  const colorProgress = useSharedValue(0);
  const noteScale = useSharedValue(1);
  const listeningPulse = useSharedValue(0.85);
  const lastNote = useSharedValue(0);
  const lastInTune = useSharedValue(0);

  useEffect(() => {
    start();
    return () => {
      stop();
    };
  }, [start, stop]);

  useEffect(() => {
    listeningPulse.value = withRepeat(
      withTiming(1.08, {
        duration: 1100,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
  }, [listeningPulse]);

  useEffect(() => {
    const cents = reading?.cents ?? 0;
    needleAngle.value = withTiming(meterAngleFromCents(cents), {
      duration: 150,
      easing: Easing.out(Easing.cubic),
    });
    colorProgress.value = withTiming(
      reading ? getBandValue(reading.colorBand) : 0,
      {
        duration: 180,
        easing: Easing.out(Easing.quad),
      },
    );
  }, [colorProgress, needleAngle, reading]);

  useEffect(() => {
    const noteKey = reading?.target.midi ?? -1;
    if (noteKey !== lastNote.value) {
      lastNote.value = noteKey;
      noteScale.value = 0.92;
      noteScale.value = withTiming(1, {
        duration: 180,
        easing: Easing.out(Easing.back(1.6)),
      });
    }

    const inTune = reading?.status === "in-tune" ? 1 : 0;
    if (inTune === 1 && lastInTune.value === 0 && Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    lastInTune.value = inTune;
  }, [lastInTune, lastNote, noteScale, reading]);

  const activeString =
    resolveStringByName(activeStringName ?? selectedStringName) ??
    GUITAR_STRINGS[0]!;

  const statusText = reading?.statusText ?? "Listening...";
  const frequencyText = reading
    ? `${reading.frequency.toFixed(1)} Hz`
    : "Listening...";
  const noteText = reading?.target.name ?? activeString.name;
  const centsText = hasSignal
    ? `${reading!.cents > 0 ? "+" : ""}${reading!.cents.toFixed(1)} cents`
    : "No signal";

  const themeTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      colorProgress.value,
      [0, 0.55, 1],
      ["#ef4444", "#facc15", "#22c55e"],
    ),
  }));

  const noteStyle = useAnimatedStyle(() => ({
    transform: [{ scale: noteScale.value }],
  }));

  const needleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${needleAngle.value}deg` }],
    backgroundColor: interpolateColor(
      colorProgress.value,
      [0, 0.55, 1],
      ["#ef4444", "#facc15", "#22c55e"],
    ),
  }));

  const ringGlowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: hasSignal ? 1 : listeningPulse.value }],
    opacity: hasSignal ? 0.95 : 0.38,
    backgroundColor: interpolateColor(
      colorProgress.value,
      [0, 0.55, 1],
      [
        "rgba(239,68,68,0.18)",
        "rgba(250,204,21,0.16)",
        "rgba(34,197,94,0.22)",
      ],
    ),
  }));

  const modeButton = (value: TunerMode, label: string) => {
    const active = mode === value;
    return (
      <Pressable
        key={value}
        onPress={() => setMode(value)}
        style={({ pressed }) => [
          styles.modeButton,
          {
            opacity: pressed ? 0.82 : 1,
            backgroundColor: active
              ? "rgba(248,250,252,0.14)"
              : "transparent",
          },
        ]}
      >
        <Text
          style={[
            styles.modeText,
            {
              color: active ? "#f8fafc" : "rgba(226,232,240,0.6)",
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <Animated.View style={[styles.ringGlow, ringGlowStyle]} />

      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, webTopInset) + 8 },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="chevron-left" size={22} color="#f8fafc" />
        </Pressable>

        <View style={styles.modeWrap}>
          {modeButton("auto", "AUTO")}
          {modeButton("manual", "MANUAL")}
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.noteBlock}>
          <Animated.Text style={[styles.noteText, noteStyle]}>
            {noteText}
          </Animated.Text>
          <Text style={styles.frequencyText}>{frequencyText}</Text>
          <Animated.Text style={[styles.statusText, themeTextStyle]}>
            {statusText}
          </Animated.Text>
        </View>

        <View style={styles.meterBlock}>
          <View style={styles.arcWrap}>
            <Svg width={ARC_SIZE} height={ARC_SIZE * 0.68}>
              {[-60, -40, -20, 0, 20, 40, 60].map((angle) => {
                const radians = (Math.PI / 180) * angle;
                const inner = ARC_RADIUS - (angle === 0 ? 18 : 10);
                const outer = ARC_RADIUS + 8;
                const x1 = ARC_CENTER + Math.sin(radians) * inner;
                const y1 = ARC_RADIUS + 28 - Math.cos(radians) * inner;
                const x2 = ARC_CENTER + Math.sin(radians) * outer;
                const y2 = ARC_RADIUS + 28 - Math.cos(radians) * outer;
                return (
                  <Line
                    key={angle}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={angle === 0 ? "rgba(248,250,252,0.96)" : "rgba(255,255,255,0.22)"}
                    strokeWidth={angle === 0 ? 3 : 2}
                    strokeLinecap="round"
                  />
                );
              })}
              <Circle
                cx={ARC_CENTER}
                cy={ARC_RADIUS + 28}
                r={14}
                fill="rgba(255,255,255,0.08)"
              />
            </Svg>

            <Animated.View style={[styles.needle, needleStyle]}>
              <View style={styles.needleStem} />
              <View style={styles.needleCap} />
            </Animated.View>
          </View>

          <View style={styles.meterLabels}>
            <Text style={styles.meterEdgeLabel}>Flat</Text>
            <Text style={styles.meterCenterLabel}>{centsText}</Text>
            <Text style={styles.meterEdgeLabel}>Sharp</Text>
          </View>
        </View>

        <View style={styles.stringRow}>
          {GUITAR_STRINGS.map((string) => {
            const active = activeString.name === string.name;
            const manualActive = mode === "manual" && selectedStringName === string.name;
            return (
              <Pressable
                key={string.midi}
                onPress={() => {
                  setSelectedStringName(string.name);
                  if (mode !== "manual") setMode("manual");
                }}
                style={({ pressed }) => [
                  styles.stringButton,
                  {
                    opacity: active ? 1 : 0.32,
                    borderColor:
                      active || manualActive
                        ? "rgba(255,255,255,0.2)"
                        : "transparent",
                    backgroundColor:
                      active || manualActive
                        ? "rgba(255,255,255,0.08)"
                        : "transparent",
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                <Text
                  style={[
                    styles.stringLabel,
                    active || manualActive ? styles.stringLabelActive : null,
                  ]}
                >
                  {string.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {(!supported || error) && (
          <Animated.Text
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(180)}
            style={styles.errorText}
          >
            {error ?? "Live pitch detection is not available in this build."}
          </Animated.Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#04060b",
  },
  ringGlow: {
    position: "absolute",
    top: 116,
    left: 24,
    right: 24,
    height: 380,
    borderRadius: 220,
  },
  header: {
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.08)",
  },
  modeWrap: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 999,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.09)",
  },
  modeButton: {
    minWidth: 76,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  modeText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.9,
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingBottom: 22,
    justifyContent: "space-between",
  },
  noteBlock: {
    alignItems: "center",
    marginTop: 34,
  },
  noteText: {
    color: "#f8fafc",
    fontSize: 138,
    lineHeight: 142,
    fontWeight: "800",
    letterSpacing: -5,
  },
  frequencyText: {
    marginTop: 4,
    color: "rgba(226,232,240,0.78)",
    fontSize: 18,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  statusText: {
    marginTop: 14,
    fontSize: 26,
    lineHeight: 30,
    fontWeight: "700",
  },
  meterBlock: {
    alignItems: "center",
    marginTop: -12,
  },
  arcWrap: {
    width: ARC_SIZE,
    height: ARC_SIZE * 0.68,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  needle: {
    position: "absolute",
    bottom: 0,
    width: 10,
    height: ARC_RADIUS + 18,
    alignItems: "center",
    justifyContent: "flex-end",
    transformOrigin: "bottom center",
  },
  needleStem: {
    width: 4,
    height: NEEDLE_LENGTH,
    borderRadius: 999,
    backgroundColor: "#facc15",
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  needleCap: {
    position: "absolute",
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(248,250,252,0.92)",
  },
  meterLabels: {
    width: "100%",
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  meterEdgeLabel: {
    color: "rgba(226,232,240,0.48)",
    fontSize: 13,
    fontWeight: "600",
  },
  meterCenterLabel: {
    color: "rgba(248,250,252,0.92)",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  stringRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  stringButton: {
    flex: 1,
    height: 58,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  stringLabel: {
    color: "rgba(248,250,252,0.72)",
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  stringLabelActive: {
    color: "#ffffff",
  },
  errorText: {
    color: "#f87171",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    paddingHorizontal: 12,
  },
});
