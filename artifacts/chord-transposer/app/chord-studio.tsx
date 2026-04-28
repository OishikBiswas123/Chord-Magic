import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChordOutput } from "@/components/ChordOutput";
import { LibraryModal } from "@/components/LibraryModal";
import { SaveSongModal } from "@/components/SaveSongModal";
import { StepSlider } from "@/components/StepSlider";
import { Toast } from "@/components/Toast";
import { useColors } from "@/hooks/useColors";
import { useThemePreference } from "@/hooks/useTheme";
import {
  Notation,
  suggestedCapo,
  transposedToText,
} from "@/lib/chordParser";

const PLACEHOLDER = `C        G
Twinkle twinkle little star
Am       F
How I wonder what you are`;

const MONO = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
})!;

const SESSION_KEY = "fretmaster:chord-studio:lastSession:v1";

type SavedSession = {
  text: string;
  offset: number;
  notation: Notation;
};

const haptic = (type: "light" | "medium" = "light") => {
  if (Platform.OS === "web") return;
  Haptics.impactAsync(
    type === "light"
      ? Haptics.ImpactFeedbackStyle.Light
      : Haptics.ImpactFeedbackStyle.Medium,
  ).catch(() => {});
};

export default function Home() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { preference, setPreference } = useThemePreference();
  const params = useLocalSearchParams<{ initialOffset?: string }>();

  const [text, setText] = useState("");
  const [offset, setOffset] = useState(0);
  const [notation, setNotation] = useState<Notation>("smart");
  const [saveOpen, setSaveOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<{
    message: string;
    icon?: React.ComponentProps<typeof Feather>["name"];
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (
      message: string,
      icon: React.ComponentProps<typeof Feather>["name"] = "check",
    ) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ message, icon });
      toastTimerRef.current = setTimeout(() => setToast(null), 1800);
    },
    [],
  );

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    [],
  );

  // ---------- Auto-save / restore last session ----------
  const hydratedRef = useRef(false);

  // Restore once on mount
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(SESSION_KEY)
      .then((raw) => {
        if (cancelled || !raw) {
          hydratedRef.current = true;
          return;
        }
        try {
          const parsed = JSON.parse(raw) as Partial<SavedSession>;
          if (typeof parsed.text === "string") setText(parsed.text);
          if (
            typeof parsed.offset === "number" &&
            Number.isFinite(parsed.offset)
          ) {
            setOffset(Math.max(-6, Math.min(6, parsed.offset)));
          }
          if (
            parsed.notation === "sharp" ||
            parsed.notation === "flat" ||
            parsed.notation === "smart"
          ) {
            setNotation(parsed.notation);
          }
        } catch {
          /* ignore corrupt session */
        }
        hydratedRef.current = true;
      })
      .catch(() => {
        hydratedRef.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist on change (debounced) — only after hydration so we don't write empty
  // values over a saved session before it loads.
  useEffect(() => {
    if (!hydratedRef.current) return;
    const t = setTimeout(() => {
      const payload: SavedSession = { text, offset, notation };
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify(payload)).catch(
        () => {},
      );
    }, 350);
    return () => clearTimeout(t);
  }, [text, offset, notation]);

  // Deep-link initialOffset param overrides
  useEffect(() => {
    const v = params.initialOffset;
    if (v != null) {
      const n = Number(v);
      if (!Number.isNaN(n)) {
        setOffset(Math.max(-6, Math.min(6, n)));
      }
    }
  }, [params.initialOffset]);

  const bump = useCallback(
    (delta: number) => {
      const next = Math.max(-6, Math.min(6, offset + delta));
      if (next !== offset) {
        setOffset(next);
        haptic("light");
      }
    },
    [offset],
  );

  const reset = useCallback(() => {
    if (offset !== 0) {
      setOffset(0);
      haptic("medium");
    }
  }, [offset]);

  const cycleTheme = useCallback(() => {
    const next: typeof preference =
      preference === "system"
        ? "light"
        : preference === "light"
        ? "dark"
        : "system";
    setPreference(next);
    haptic("light");
  }, [preference, setPreference]);

  const themeIcon =
    preference === "light"
      ? "sun"
      : preference === "dark"
      ? "moon"
      : ("smartphone" as const);

  const stepLabel =
    offset === 0
      ? "0 steps"
      : offset > 0
      ? `+${offset} step${offset === 1 ? "" : "s"}`
      : `${offset} step${offset === -1 ? "" : "s"}`;

  // ---------- Capo / Copy / Share ----------
  const capo = useMemo(() => suggestedCapo(offset), [offset]);

  const transposedText = useMemo(
    () => transposedToText(text, offset, notation),
    [text, offset, notation],
  );

  const hasContent = text.trim().length > 0;

  const handleCopy = useCallback(async () => {
    if (!hasContent) return;
    haptic("light");
    try {
      await Clipboard.setStringAsync(transposedText);
      showToast("Copied to clipboard", "check");
    } catch {
      showToast("Couldn't copy", "alert-circle");
    }
  }, [hasContent, transposedText, showToast]);

  const handleShare = useCallback(async () => {
    if (!hasContent) return;
    haptic("light");
    const message = transposedText;
    try {
      if (Platform.OS === "web") {
        const nav = (typeof navigator !== "undefined" ? navigator : null) as
          | (Navigator & {
              share?: (data: { title?: string; text?: string }) => Promise<void>;
            })
          | null;
        if (nav?.share) {
          await nav.share({ title: "Chords", text: message });
          return;
        }
        // Fallback on web: copy to clipboard
        await Clipboard.setStringAsync(message);
        showToast("Copied — paste to share", "share-2");
        return;
      }
      await Share.share({ message });
    } catch {
      // user dismissed or share failed — no toast needed
    }
  }, [hasContent, transposedText, showToast]);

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
        <View style={styles.headerLeft}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [
              styles.headerIcon,
              {
                backgroundColor: colors.secondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Feather
              name="chevron-left"
              size={22}
              color={colors.secondaryForeground}
            />
          </Pressable>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              Transpose Your Chords
            </Text>
            <Text
              style={[styles.headerSub, { color: colors.mutedForeground }]}
            >
              Paste, transpose, play
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            onPress={cycleTheme}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: colors.secondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Feather
              name={themeIcon}
              size={18}
              color={colors.secondaryForeground}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              haptic("light");
              setLibraryOpen(true);
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: colors.secondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Feather
              name="bookmark"
              size={18}
              color={colors.secondaryForeground}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, webBottomInset) + 32,
          gap: 16,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Input card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>
              Your chords
            </Text>
            {text.length > 0 && (
              <Pressable
                onPress={() => {
                  haptic("light");
                  setText("");
                }}
                hitSlop={8}
              >
                <Text style={[styles.linkBtn, { color: colors.primary }]}>
                  Clear
                </Text>
              </Pressable>
            )}
          </View>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder={PLACEHOLDER}
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              {
                color: colors.foreground,
                fontFamily: MONO,
                minHeight: 140,
              },
            ]}
            textAlignVertical="top"
            autoCorrect={false}
            autoCapitalize="none"
            spellCheck={false}
          />
        </View>

        {/* Transpose controls */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <View style={styles.controlsHeader}>
            <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>
              Transpose
            </Text>
            <View style={styles.stepBadgeWrap}>
              <Text
                style={[styles.stepBadge, { color: colors.stepIndicator }]}
              >
                {stepLabel}
              </Text>
            </View>
          </View>

          <View style={styles.bumpRow}>
            <Pressable
              onPress={() => bump(-1)}
              style={({ pressed }) => [
                styles.bumpBtn,
                {
                  backgroundColor: colors.secondary,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Feather
                name="minus"
                size={20}
                color={colors.secondaryForeground}
              />
              <Text
                style={[
                  styles.bumpText,
                  { color: colors.secondaryForeground },
                ]}
              >
                Scale
              </Text>
            </Pressable>
            <Pressable
              onPress={reset}
              style={({ pressed }) => [
                styles.resetBtn,
                {
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Feather
                name="rotate-ccw"
                size={16}
                color={colors.foreground}
              />
              <Text style={[styles.resetText, { color: colors.foreground }]}>
                Reset
              </Text>
            </Pressable>
            <Pressable
              onPress={() => bump(1)}
              style={({ pressed }) => [
                styles.bumpBtn,
                {
                  backgroundColor: colors.primary,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Feather
                name="plus"
                size={20}
                color={colors.primaryForeground}
              />
              <Text
                style={[styles.bumpText, { color: colors.primaryForeground }]}
              >
                Scale
              </Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 8 }}>
            <StepSlider value={offset} min={-6} max={6} onChange={setOffset} />
            <View style={styles.sliderLabels}>
              <Text
                style={[styles.sliderTick, { color: colors.mutedForeground }]}
              >
                −6
              </Text>
              <Text
                style={[styles.sliderTick, { color: colors.mutedForeground }]}
              >
                0
              </Text>
              <Text
                style={[styles.sliderTick, { color: colors.mutedForeground }]}
              >
                +6
              </Text>
            </View>
          </View>

          {/* Capo suggestion */}
          {capo != null && (
            <View
              style={[
                styles.capoRow,
                {
                  backgroundColor: colors.accent,
                  borderColor: colors.border,
                  borderRadius: colors.radius - 2,
                },
              ]}
            >
              <View
                style={[
                  styles.capoIcon,
                  { backgroundColor: colors.accentForeground + "22" },
                ]}
              >
                <Feather
                  name="git-commit"
                  size={14}
                  color={colors.accentForeground}
                />
              </View>
              <Text
                style={[styles.capoLabel, { color: colors.accentForeground }]}
              >
                Suggested Capo
              </Text>
              <Text
                style={[styles.capoFret, { color: colors.accentForeground }]}
              >
                Fret {capo}
              </Text>
            </View>
          )}
        </View>

        {/* Notation toggle */}
        <View
          style={[
            styles.card,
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
              { color: colors.mutedForeground, marginBottom: 10 },
            ]}
          >
            Notation
          </Text>
          <View
            style={[
              styles.segment,
              {
                backgroundColor: colors.secondary,
                borderRadius: colors.radius,
              },
            ]}
          >
            {(
              [
                { v: "sharp" as const, label: "Sharps  ♯" },
                { v: "flat" as const, label: "Flats  ♭" },
                { v: "smart" as const, label: "Smart" },
              ] as const
            ).map((opt) => {
              const active = notation === opt.v;
              return (
                <Pressable
                  key={opt.v}
                  onPress={() => {
                    haptic("light");
                    setNotation(opt.v);
                  }}
                  style={({ pressed }) => [
                    styles.segmentItem,
                    {
                      backgroundColor: active ? colors.card : "transparent",
                      borderRadius: colors.radius - 2,
                      opacity: pressed ? 0.8 : 1,
                      shadowColor: active ? "#000" : "transparent",
                      shadowOpacity: active ? 0.06 : 0,
                      shadowRadius: 4,
                      shadowOffset: { width: 0, height: 1 },
                      elevation: active ? 1 : 0,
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
        </View>

        {/* Output */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>
              Output
            </Text>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: colors.chordBg, borderColor: colors.chord },
              ]}
            >
              <Text style={[styles.legendText, { color: colors.chord }]}>
                Chord
              </Text>
            </View>
          </View>
          <ChordOutput text={text} offset={offset} notation={notation} />

          {hasContent && (
            <View style={styles.outputActions}>
              <Pressable
                onPress={handleCopy}
                style={({ pressed }) => [
                  styles.outputBtn,
                  {
                    backgroundColor: colors.secondary,
                    borderRadius: colors.radius,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Feather
                  name="copy"
                  size={16}
                  color={colors.secondaryForeground}
                />
                <Text
                  style={[
                    styles.outputBtnText,
                    { color: colors.secondaryForeground },
                  ]}
                >
                  Copy
                </Text>
              </Pressable>
              <Pressable
                onPress={handleShare}
                style={({ pressed }) => [
                  styles.outputBtn,
                  {
                    backgroundColor: colors.secondary,
                    borderRadius: colors.radius,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Feather
                  name="share-2"
                  size={16}
                  color={colors.secondaryForeground}
                />
                <Text
                  style={[
                    styles.outputBtnText,
                    { color: colors.secondaryForeground },
                  ]}
                >
                  Share
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Save */}
        <Pressable
          onPress={() => {
            if (!hasContent) return;
            haptic("light");
            setSaveOpen(true);
          }}
          disabled={!hasContent}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.foreground,
              borderRadius: colors.radius,
              opacity: !hasContent ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="save" size={18} color={colors.background} />
          <Text style={[styles.saveText, { color: colors.background }]}>
            Save Song
          </Text>
        </Pressable>
      </ScrollView>

      <SaveSongModal
        visible={saveOpen}
        onClose={() => setSaveOpen(false)}
        content={text}
      />
      <LibraryModal
        visible={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onLoad={(song) => {
          setText(song.content);
          setOffset(0);
        }}
      />

      <Toast
        visible={!!toast}
        message={toast?.message ?? ""}
        icon={toast?.icon}
        bottomOffset={Math.max(insets.bottom, webBottomInset) + 24}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  headerSub: {
    fontSize: 12,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  linkBtn: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    fontSize: 14,
    lineHeight: 22,
    padding: 0,
  },
  controlsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  stepBadgeWrap: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stepBadge: {
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  bumpRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  bumpBtn: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  bumpText: {
    fontSize: 14,
    fontWeight: "700",
  },
  resetBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  resetText: {
    fontSize: 13,
    fontWeight: "600",
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sliderTick: {
    fontSize: 11,
    fontWeight: "600",
  },
  capoRow: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  capoIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  capoLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    flex: 1,
  },
  capoFret: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  segment: {
    flexDirection: "row",
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: {
    fontSize: 13,
  },
  legendDot: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: 999,
  },
  legendText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  outputActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  outputBtn: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  outputBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
  },
  saveText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
