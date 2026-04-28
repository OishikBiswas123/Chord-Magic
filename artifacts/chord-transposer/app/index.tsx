import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useThemePreference } from "@/hooks/useTheme";

type Card = {
  title: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  route: "/tuner" | "/chord-studio" | "/learner" | "/scale";
  bg: string;
  fg: string;
};

const haptic = () => {
  if (Platform.OS === "web") return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { preference, setPreference } = useThemePreference();

  const cards: Card[] = [
    {
      title: "Transpose Your Chords",
      subtitle: "Change chords to match your voice",
      icon: "music",
      route: "/chord-studio",
      bg: colors.scheme === "dark" ? "#1e1b4b" : "#eef2ff",
      fg: colors.scheme === "dark" ? "#c7d2fe" : "#4338ca",
    },
    {
      title: "Find Your Scale",
      subtitle: "Discover your perfect singing key",
      icon: "mic",
      route: "/scale",
      bg: colors.scheme === "dark" ? "#1c2e1f" : "#ecfdf5",
      fg: colors.scheme === "dark" ? "#86efac" : "#047857",
    },
    {
      title: "Guitar Tuner",
      subtitle: "Tune your guitar accurately",
      icon: "activity",
      route: "/tuner",
      bg: colors.scheme === "dark" ? "#1e293b" : "#ecfeff",
      fg: colors.scheme === "dark" ? "#67e8f9" : "#0e7490",
    },
    {
      title: "Learn Chords",
      subtitle: "Practice and master guitar chords",
      icon: "book-open",
      route: "/learner",
      bg: colors.scheme === "dark" ? "#3f1d1d" : "#fff1f2",
      fg: colors.scheme === "dark" ? "#fda4af" : "#be123c",
    },
  ];

  const cycleTheme = () => {
    const next: typeof preference =
      preference === "system"
        ? "light"
        : preference === "light"
        ? "dark"
        : "system";
    setPreference(next);
    haptic();
  };

  const themeIcon =
    preference === "light"
      ? "sun"
      : preference === "dark"
      ? "moon"
      : ("smartphone" as const);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={colors.scheme === "dark" ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: Math.max(insets.top, webTopInset) + 12,
          paddingBottom: Math.max(insets.bottom, webBottomInset) + 24,
          paddingHorizontal: 20,
        }}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.brand, { color: colors.foreground }]}>
              FretMaster
            </Text>
            <Text style={[styles.tag, { color: colors.mutedForeground }]}>
              Your guitar companion
            </Text>
          </View>
          <Pressable
            onPress={cycleTheme}
            hitSlop={10}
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
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          What's on your mind?
        </Text>

        <View style={styles.grid}>
          {cards.map((card) => (
            <Pressable
              key={card.route}
              onPress={() => {
                haptic();
                router.push(card.route);
              }}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: card.bg,
                  borderRadius: colors.radius + 4,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                  opacity: pressed ? 0.95 : 1,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.cardIcon,
                  { backgroundColor: card.fg + "22" },
                ]}
              >
                <Feather name={card.icon} size={22} color={card.fg} />
              </View>
              <Text style={[styles.cardTitle, { color: card.fg }]}>
                {card.title}
              </Text>
              <Text style={[styles.cardSub, { color: card.fg, opacity: 0.7 }]}>
                {card.subtitle}
              </Text>
              <View style={styles.cardArrow}>
                <Feather name="arrow-up-right" size={16} color={card.fg} />
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.footerHint}>
          <Feather name="info" size={13} color={colors.mutedForeground} />
          <Text
            style={[
              styles.footerHintText,
              { color: colors.mutedForeground },
            ]}
          >
            Tuner & vocal pitch features use your microphone.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  brand: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  tag: {
    fontSize: 13,
    marginTop: 2,
    fontWeight: "500",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 14,
  },
  grid: {
    flexDirection: "column",
    alignItems: "center",
    gap: 22,
  },
  card: {
    width: "100%",
    minHeight: 150,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "flex-end",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "auto",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 12,
  },
  cardSub: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: "500",
    lineHeight: 16,
  },
  cardArrow: {
    position: "absolute",
    top: 14,
    right: 14,
    opacity: 0.6,
  },
  footerHint: {
    marginTop: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footerHintText: {
    fontSize: 12,
  },
});
