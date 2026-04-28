import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  HeadstockIcon,
  ScaleIcon,
  TransposeIcon,
  TunerIcon,
} from "@/components/AppIcons";
import { useColors } from "@/hooks/useColors";
import { useThemePreference } from "@/hooks/useTheme";

const HERO = require("../assets/images/fretmaster-hero.png");

type IconComp = React.ComponentType<{ size?: number; color?: string }>;

type Card = {
  title: string;
  subtitle: string;
  Icon: IconComp;
  route: "/tuner" | "/chord-studio" | "/learner" | "/scale";
  tint: string;
  glow: string;
  gradient: [string, string];
};

const CARDS: Card[] = [
  {
    title: "Transpose Your Chords",
    subtitle: "Change and adjust chords to\nmatch your voice.",
    Icon: TransposeIcon,
    route: "/chord-studio",
    tint: "#c4b5fd",
    glow: "rgba(139, 92, 246, 0.55)",
    gradient: ["#8b5cf6", "#4c1d95"],
  },
  {
    title: "Find Your Scale",
    subtitle: "Discover your perfect\nsinging key.",
    Icon: ScaleIcon,
    route: "/scale",
    tint: "#fdba74",
    glow: "rgba(249, 115, 22, 0.55)",
    gradient: ["#fb923c", "#9a3412"],
  },
  {
    title: "Guitar Tuner",
    subtitle: "Tune your guitar\naccurately.",
    Icon: TunerIcon,
    route: "/tuner",
    tint: "#6ee7b7",
    glow: "rgba(16, 185, 129, 0.55)",
    gradient: ["#10b981", "#065f46"],
  },
  {
    title: "Learn Chords",
    subtitle: "Practice and master\nguitar chords.",
    Icon: HeadstockIcon,
    route: "/learner",
    tint: "#93c5fd",
    glow: "rgba(59, 130, 246, 0.55)",
    gradient: ["#3b82f6", "#1e40af"],
  },
];

const haptic = () => {
  if (Platform.OS === "web") return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

function AnimatedHero() {
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);
  const glow = useSharedValue(0.55);
  const aura = useSharedValue(0.35);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.04, {
        duration: 5200,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
    translateY.value = withRepeat(
      withTiming(-6, {
        duration: 4200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    glow.value = withRepeat(
      withTiming(0.95, {
        duration: 2600,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    aura.value = withRepeat(
      withTiming(0.7, {
        duration: 3400,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, []);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  const auraStyle = useAnimatedStyle(() => ({
    opacity: aura.value,
    transform: [{ scale: 1 + (glow.value - 0.55) * 0.15 }],
  }));

  return (
    <View style={styles.heroWrap}>
      <Animated.View
        pointerEvents="none"
        style={[styles.aura, styles.auraPurple, auraStyle]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.aura, styles.auraOrange, glowStyle]}
      />
      <Animated.View style={[styles.heroImageWrap, imageStyle]}>
        <Image
          source={HERO}
          style={styles.heroImage}
          contentFit="contain"
          transition={300}
        />
      </Animated.View>
      <LinearGradient
        colors={["transparent", "rgba(7, 5, 16, 0.55)", "#070510"]}
        style={styles.heroFade}
        pointerEvents="none"
      />
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { preference, setPreference } = useThemePreference();
  const { scheme } = useColors();
  const isDark = scheme === "dark";

  const themed = {
    bgGradient: isDark
      ? (["#0c0414", "#070510", "#02010a"] as const)
      : (["#f5f1ff", "#fefcff", "#ffffff"] as const),
    cardBg: isDark ? "rgba(13, 10, 22, 0.96)" : "#ffffff",
    cardBorderMid: isDark ? "rgba(255,255,255,0.06)" : "rgba(15, 12, 30, 0.04)",
    title: isDark ? "#f4f3fa" : "#1a1330",
    subtitle: isDark ? "rgba(229, 227, 238, 0.62)" : "#615b78",
    iconBtnBg: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(15, 12, 30, 0.05)",
    iconBtnBorder: isDark
      ? "rgba(255, 255, 255, 0.1)"
      : "rgba(15, 12, 30, 0.08)",
    iconBtnIcon: isDark ? "#e5e3ee" : "#3a3252",
    footer: isDark ? "rgba(229, 227, 238, 0.45)" : "rgba(58, 50, 82, 0.55)",
    heroShadow: isDark ? "#a78bfa" : "#1a1330",
    heroFrameBg: isDark ? "transparent" : "#0a0510",
  };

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

  const themeIcon: React.ComponentProps<typeof Feather>["name"] =
    preference === "light"
      ? "sun"
      : preference === "dark"
        ? "moon"
        : "smartphone";

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: themed.bgGradient[1] }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {/* Ambient backdrop */}
      <LinearGradient
        colors={themed.bgGradient}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentContainerStyle={{
          paddingTop: Math.max(insets.top, webTopInset),
          paddingBottom: Math.max(insets.bottom, webBottomInset) + 28,
        }}
      >
        {/* Floating theme toggle */}
        <View
          style={[
            styles.topBar,
            { top: Math.max(insets.top, webTopInset) + 8 },
          ]}
        >
          <Pressable
            onPress={cycleTheme}
            hitSlop={10}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                opacity: pressed ? 0.7 : 1,
                backgroundColor: themed.iconBtnBg,
                borderColor: themed.iconBtnBorder,
              },
            ]}
          >
            <Feather name={themeIcon} size={16} color={themed.iconBtnIcon} />
          </Pressable>
        </View>

        {isDark ? (
          <AnimatedHero />
        ) : (
          <View
            style={{
              shadowColor: themed.heroShadow,
              shadowOpacity: 0.22,
              shadowRadius: 28,
              shadowOffset: { width: 0, height: 12 },
              elevation: 12,
              backgroundColor: themed.heroFrameBg,
              borderRadius: 28,
              marginHorizontal: 16,
              marginTop: 8,
              overflow: "hidden",
            }}
          >
            <AnimatedHero />
          </View>
        )}

        <View style={styles.list}>
          {CARDS.map((card) => (
            <Pressable
              key={card.route}
              onPress={() => {
                haptic();
                router.push(card.route);
              }}
              style={({ pressed }) => [
                styles.cardOuter,
                {
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                  opacity: pressed ? 0.92 : 1,
                  shadowColor: card.tint,
                },
              ]}
            >
              <LinearGradient
                colors={[
                  card.tint + (isDark ? "66" : "99"),
                  themed.cardBorderMid,
                  card.tint + (isDark ? "1a" : "33"),
                ]}
                locations={[0, 0.5, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardBorder}
              >
                <View style={[styles.card, { backgroundColor: themed.cardBg }]}>
                  <LinearGradient
                    colors={card.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.iconTile,
                      {
                        borderColor: card.tint + "66",
                        shadowColor: card.tint,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={[
                        "rgba(255,255,255,0.32)",
                        "rgba(255,255,255,0.0)",
                      ]}
                      start={{ x: 0.5, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={StyleSheet.absoluteFill}
                      pointerEvents="none"
                    />
                    <card.Icon size={32} color="#ffffff" />
                  </LinearGradient>
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: themed.title }]}>
                      {card.title}
                    </Text>
                    <Text style={[styles.cardSub, { color: themed.subtitle }]}>
                      {card.subtitle}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={26} color={card.tint} />
                </View>
              </LinearGradient>
            </Pressable>
          ))}
        </View>

        <View style={styles.footerHint}>
          <Feather name="info" size={12} color={themed.footer} />
          <Text style={[styles.footerHintText, { color: themed.footer }]}>
            Tuner & vocal pitch features use your microphone.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#070510",
  },
  topBar: {
    position: "absolute",
    right: 16,
    zIndex: 5,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },

  // Hero
  heroWrap: {
    width: "100%",
    height: 380,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  heroImageWrap: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  aura: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  auraPurple: {
    backgroundColor: "rgba(139, 92, 246, 0.32)",
    top: -20,
    right: -90,
  },
  auraOrange: {
    backgroundColor: "rgba(249, 115, 22, 0.24)",
    top: 90,
    left: -110,
  },
  heroFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
  },

  // Cards
  list: {
    marginTop: -4,
    paddingHorizontal: 18,
    gap: 16,
  },
  cardOuter: {
    borderRadius: 22,
    shadowOpacity: 0.35,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  cardBorder: {
    borderRadius: 22,
    padding: 1.5,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 21,
    backgroundColor: "rgba(13, 10, 22, 0.96)",
  },
  iconTile: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    overflow: "hidden",
    shadowOpacity: 0.8,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    color: "#f4f3fa",
    fontSize: 17,
    fontWeight: "700",
    fontFamily: Platform.select({
      ios: "Inter_700Bold",
      android: "Inter_700Bold",
      default: "Inter_700Bold",
    }),
    letterSpacing: -0.2,
  },
  cardSub: {
    marginTop: 4,
    color: "rgba(229, 227, 238, 0.62)",
    fontSize: 13,
    lineHeight: 17,
    fontFamily: Platform.select({
      ios: "Inter_400Regular",
      android: "Inter_400Regular",
      default: "Inter_400Regular",
    }),
  },
  footerHint: {
    marginTop: 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footerHintText: {
    fontSize: 12,
    color: "rgba(229, 227, 238, 0.45)",
  },
});
