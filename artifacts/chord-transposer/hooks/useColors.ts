import { useColorScheme } from "react-native";

import colors from "@/constants/colors";
import { useThemePreference } from "@/hooks/useTheme";

export function useColors() {
  const systemScheme = useColorScheme();
  const { preference } = useThemePreference();
  const effective =
    preference === "system" ? systemScheme ?? "light" : preference;
  const palette = effective === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius, scheme: effective };
}
