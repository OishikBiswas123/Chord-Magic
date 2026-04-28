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
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Text as SvgText,
} from "react-native-svg";

import {
  HeadstockIcon,
  ScaleIcon,
  TransposeIcon,
  TunerIcon,
} from "@/components/AppIcons";
import { useColors } from "@/hooks/useColors";
import { useThemePreference } from "@/hooks/useTheme";

const GUITAR = require("../assets/images/guitar-neon.png");
const CLOUD_PB = require("../assets/images/cloud-pinkblue.png");
const CLOUD_OP = require("../assets/images/cloud-orangepurple.png");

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

type CloudProps = {
  source: number;
  size: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  duration: number;
  opacity: number;
  delay: number;
};

function FloatingCloud({
  source,
  size,
  startX,
  startY,
  dx,
  dy,
  duration,
  opacity,
  delay,
}: CloudProps) {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  useEffect(() => {
    tx.value = withDelay(
      delay,
      withRepeat(
        withTiming(dx, { duration, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    ty.value = withDelay(
      delay + 400,
      withRepeat(
        withTiming(dy, {
          duration: Math.round(duration * 0.83),
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      ),
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: startX,
          top: startY,
          width: size,
          height: size,
          opacity,
        },
        animatedStyle,
      ]}
    >
      <Image
        source={source}
        style={{ width: "100%", height: "100%" }}
        contentFit="contain"
      />
    </Animated.View>
  );
}

function AnimatedClouds({
  width,
  height,
  intensity,
}: {
  width: number;
  height: number;
  intensity: number;
}) {
  const w = width;
  const h = height;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <FloatingCloud
        source={CLOUD_PB}
        size={Math.max(380, w * 0.95)}
        startX={-w * 0.25}
        startY={h * 0.05}
        dx={70}
        dy={-40}
        duration={11000}
        opacity={0.55 * intensity}
        delay={0}
      />
      <FloatingCloud
        source={CLOUD_OP}
        size={Math.max(360, w * 0.9)}
        startX={w * 0.25}
        startY={h * 0.32}
        dx={-60}
        dy={50}
        duration={13000}
        opacity={0.5 * intensity}
        delay={1200}
      />
      <FloatingCloud
        source={CLOUD_PB}
        size={Math.max(280, w * 0.7)}
        startX={w * 0.4}
        startY={h * 0.6}
        dx={80}
        dy={-50}
        duration={15000}
        opacity={0.42 * intensity}
        delay={2400}
      />
      <FloatingCloud
        source={CLOUD_OP}
        size={Math.max(260, w * 0.65)}
        startX={-w * 0.15}
        startY={h * 0.78}
        dx={-40}
        dy={-60}
        duration={12000}
        opacity={0.4 * intensity}
        delay={3600}
      />
    </View>
  );
}

function FretmasterWordmark({ width = 280 }: { width?: number }) {
  const height = Math.round(width * 0.2);
  const fontSize = Math.round(width * 0.13);
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <SvgLinearGradient id="wm" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#fb923c" />
          <Stop offset="0.35" stopColor="#ec4899" />
          <Stop offset="0.7" stopColor="#a855f7" />
          <Stop offset="1" stopColor="#3b82f6" />
        </SvgLinearGradient>
      </Defs>
      <SvgText
        x={width / 2}
        y={height * 0.78}
        fontSize={fontSize}
        fontWeight="900"
        textAnchor="middle"
        fill="url(#wm)"
        letterSpacing={2}
      >
        FRETMASTER
      </SvgText>
    </Svg>
  );
}

function AnimatedGuitar() {
  const { scheme } = useColors();
  const isDark = scheme === "dark";
  const taglineColor = isDark
    ? "rgba(229, 227, 238, 0.78)"
    : "rgba(58, 50, 82, 0.78)";
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.025, {
        duration: 5200,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
    translateY.value = withRepeat(
      withTiming(-4, {
        duration: 4200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, []);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  return (
    <View style={styles.heroWrap}>
      <Animated.View style={[styles.guitarWrap, imageStyle]}>
        <Image
          source={GUITAR}
          style={styles.guitarImage}
          contentFit="contain"
          transition={300}
        />
      </Animated.View>
      <View style={styles.wordmarkWrap}>
        <FretmasterWordmark width={260} />
        <Text style={[styles.tagline, { color: taglineColor }]}>
          Your Guitar. Your Music. Your Way.
        </Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { preference, setPreference } = useThemePreference();
  const { scheme } = useColors();
  const isDark = scheme === "dark";
  const { width: winW, height: winH } = useWindowDimensions();

  const themed = {
    bgGradient: isDark
      ? (["#0c0414", "#070510", "#02010a"] as const)
      : (["#f5f1ff", "#fefcff", "#ffffff"] as const),
    cardBg: isDark ? "rgba(13, 10, 22, 0.92)" : "rgba(255, 255, 255, 0.92)",
    cardBorderMid: isDark ? "rgba(255,255,255,0.06)" : "rgba(15, 12, 30, 0.04)",
    title: isDark ? "#f4f3fa" : "#1a1330",
    subtitle: isDark ? "rgba(229, 227, 238, 0.62)" : "#615b78",
    iconBtnBg: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 12, 30, 0.05)",
    iconBtnBorder: isDark
      ? "rgba(255, 255, 255, 0.12)"
      : "rgba(15, 12, 30, 0.08)",
    iconBtnIcon: isDark ? "#e5e3ee" : "#3a3252",
    footer: isDark ? "rgba(229, 227, 238, 0.55)" : "rgba(58, 50, 82, 0.6)",
    tagline: isDark ? "rgba(229, 227, 238, 0.78)" : "rgba(58, 50, 82, 0.78)",
    cloudIntensity: isDark ? 1 : 0.5,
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

      <AnimatedClouds
        width={winW}
        height={winH}
        intensity={themed.cloudIntensity}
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

        <AnimatedGuitar />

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
    paddingTop: 8,
    paddingBottom: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  guitarWrap: {
    width: "100%",
    height: 360,
    alignItems: "center",
    justifyContent: "center",
  },
  guitarImage: {
    width: "78%",
    height: "100%",
  },
  wordmarkWrap: {
    marginTop: -6,
    alignItems: "center",
    justifyContent: "center",
  },
  tagline: {
    marginTop: 4,
    fontSize: 12,
    letterSpacing: 0.4,
    color: "rgba(229, 227, 238, 0.78)",
    fontFamily: Platform.select({
      ios: "Inter_400Regular",
      android: "Inter_400Regular",
      default: "Inter_400Regular",
    }),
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
