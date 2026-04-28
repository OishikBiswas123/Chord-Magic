import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
  GUITAR_STRINGS,
  midiToNoteName,
  nearestGuitarString,
  useMicPitch,
} from "@/lib/audio";

type Mode = "acoustic" | "classical";

export default function TunerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pitch, listening, start, stop, error, supported } = useMicPitch();
  const [mode, setMode] = useState<Mode>("acoustic");

  const reading = useMemo(() => {
    if (!pitch.frequency) return null;
    const target = nearestGuitarString(pitch.frequency);
    const cents = centsOff(pitch.frequency, target.midi);
    const midi = frequencyToMidi(pitch.frequency);
    return {
      target,
      cents,
      noteName: midiToNoteName(midi),
      freq: pitch.frequency,
    };
  }, [pitch]);

  const tuningStatus =
    reading && Math.abs(reading.cents) < 5
      ? "in-tune"
      : reading && reading.cents > 0
      ? "sharp"
      : reading
      ? "flat"
      : "idle";

  const statusColor =
    tuningStatus === "in-tune"
      ? "#10b981"
      : tuningStatus === "sharp"
      ? "#f97316"
      : tuningStatus === "flat"
      ? "#3b82f6"
      : colors.mutedForeground;

  const meterValue = Math.max(-50, Math.min(50, reading?.cents ?? 0));
  const meterPct = (meterValue + 50) / 100; // 0..1

  // Subtle pulse on the big note when in tune.
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (tuningStatus !== "in-tune") {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.06,
          duration: 600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [tuningStatus, pulse]);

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
          Guitar Tuner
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
        {/* Mode toggle */}
        <View
          style={[
            styles.segment,
            {
              backgroundColor: colors.secondary,
              borderRadius: colors.radius,
            },
          ]}
        >
          {(["acoustic", "classical"] as Mode[]).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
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
                  {m === "acoustic" ? "Acoustic" : "Classical"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Big note display */}
        <View
          style={[
            styles.noteCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius + 4,
            },
          ]}
        >
          <Text
            style={[
              styles.statusLabel,
              { color: statusColor },
            ]}
          >
            {tuningStatus === "in-tune"
              ? "IN TUNE"
              : tuningStatus === "sharp"
              ? "SHARP ▲"
              : tuningStatus === "flat"
              ? "FLAT ▼"
              : listening
              ? "LISTENING…"
              : "TAP TO START"}
          </Text>
          <Animated.Text
            style={[
              styles.bigNote,
              {
                color: reading ? statusColor : colors.foreground,
                transform: [{ scale: pulse }],
              },
            ]}
          >
            {reading?.noteName ?? "—"}
          </Animated.Text>
          <Text
            style={[styles.freqLabel, { color: colors.mutedForeground }]}
          >
            {reading
              ? `${reading.freq.toFixed(1)} Hz · target ${reading.target.name} (${reading.target.freq.toFixed(2)} Hz)`
              : "Play any string"}
          </Text>

          {/* Meter */}
          <View style={styles.meterWrap}>
            <View
              style={[
                styles.meterTrack,
                { backgroundColor: colors.border },
              ]}
            />
            {/* Tick marks */}
            {[-50, -25, 0, 25, 50].map((v) => (
              <View
                key={v}
                style={[
                  styles.meterTick,
                  {
                    left: `${((v + 50) / 100) * 100}%`,
                    backgroundColor:
                      v === 0 ? colors.foreground : colors.border,
                    height: v === 0 ? 18 : 10,
                    top: v === 0 ? 11 : 15,
                  },
                ]}
              />
            ))}
            {/* Needle */}
            <View
              style={[
                styles.meterNeedle,
                {
                  left: `${meterPct * 100}%`,
                  backgroundColor: statusColor,
                  opacity: reading ? 1 : 0.25,
                },
              ]}
            />
            <View style={styles.meterLabels}>
              <Text
                style={[
                  styles.meterLabelText,
                  { color: colors.mutedForeground },
                ]}
              >
                ♭
              </Text>
              <Text
                style={[
                  styles.meterLabelText,
                  { color: colors.mutedForeground },
                ]}
              >
                0
              </Text>
              <Text
                style={[
                  styles.meterLabelText,
                  { color: colors.mutedForeground },
                ]}
              >
                ♯
              </Text>
            </View>
          </View>
        </View>

        {/* Strings reference */}
        <View
          style={[
            styles.stringsCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <Text
            style={[
              styles.cardLabel,
              { color: colors.mutedForeground, marginBottom: 12 },
            ]}
          >
            {mode === "acoustic"
              ? "Standard tuning · E A D G B e"
              : "Classical tuning · E A D G B e"}
          </Text>
          <View style={styles.stringsRow}>
            {GUITAR_STRINGS.map((s) => {
              const active =
                reading && reading.target.name === s.name && reading.target.midi === s.midi;
              return (
                <View
                  key={s.midi}
                  style={[
                    styles.stringPill,
                    {
                      backgroundColor: active
                        ? statusColor + "22"
                        : colors.secondary,
                      borderColor: active ? statusColor : "transparent",
                      borderRadius: colors.radius,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.stringName,
                      {
                        color: active ? statusColor : colors.foreground,
                      },
                    ]}
                  >
                    {s.name}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Action button */}
        <Pressable
          onPress={() => {
            if (listening) stop();
            else start();
          }}
          disabled={!supported && !listening}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: listening ? colors.destructive : colors.primary,
              borderRadius: colors.radius,
              opacity: !supported && !listening ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather
            name={listening ? "square" : "mic"}
            size={20}
            color={
              listening
                ? colors.destructiveForeground
                : colors.primaryForeground
            }
          />
          <Text
            style={[
              styles.actionText,
              {
                color: listening
                  ? colors.destructiveForeground
                  : colors.primaryForeground,
              },
            ]}
          >
            {listening ? "Stop tuner" : "Start tuner"}
          </Text>
        </Pressable>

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
              style={[
                styles.warnText,
                { color: colors.accentForeground },
              ]}
            >
              Live pitch detection is temporarily disabled on native Expo builds
              so the tuner screen stays stable.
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
            <Text
              style={[styles.warnText, { color: colors.destructive }]}
            >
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
  segment: {
    flexDirection: "row",
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: { fontSize: 14 },
  noteCard: {
    padding: 24,
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  bigNote: {
    fontSize: 96,
    fontWeight: "800",
    lineHeight: 110,
    marginTop: 8,
    letterSpacing: -2,
  },
  freqLabel: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 24,
    fontWeight: "500",
  },
  meterWrap: {
    width: "100%",
    height: 48,
    position: "relative",
  },
  meterTrack: {
    position: "absolute",
    top: 19,
    left: 0,
    right: 0,
    height: 2,
    borderRadius: 1,
  },
  meterTick: {
    position: "absolute",
    width: 2,
    borderRadius: 1,
    marginLeft: -1,
  },
  meterNeedle: {
    position: "absolute",
    top: 8,
    width: 4,
    height: 24,
    borderRadius: 2,
    marginLeft: -2,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  meterLabels: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  meterLabelText: {
    fontSize: 13,
    fontWeight: "600",
  },
  stringsCard: {
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  stringsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  stringPill: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  stringName: {
    fontSize: 16,
    fontWeight: "700",
  },
  actionBtn: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  actionText: {
    fontSize: 16,
    fontWeight: "700",
  },
  warnCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    alignItems: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
  },
  warnText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
