import React, { useCallback, useRef, useState } from "react";
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

type Props = {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
};

export function StepSlider({ value, min, max, onChange }: Props) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setWidth(w);
    widthRef.current = w;
  }, []);

  const valueFromX = useCallback(
    (x: number) => {
      const w = widthRef.current;
      if (w <= 0) return value;
      const ratio = Math.max(0, Math.min(1, x / w));
      const range = max - min;
      const raw = min + ratio * range;
      return Math.round(raw);
    },
    [min, max, value],
  );

  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      const v = valueFromX(e.nativeEvent.locationX);
      if (v !== value) onChange(v);
    },
    [valueFromX, onChange, value],
  );

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const v = valueFromX(e.nativeEvent.locationX);
        onChange(v);
      },
      onPanResponderMove: (e) => {
        const v = valueFromX(e.nativeEvent.locationX);
        onChange(v);
      },
    }),
  ).current;

  const range = max - min;
  const ratio = range === 0 ? 0 : (value - min) / range;
  const thumbX = ratio * width;

  const ticks = [];
  for (let i = min; i <= max; i++) {
    const tickRatio = (i - min) / range;
    const isActive = i === value;
    const isZero = i === 0;
    ticks.push(
      <View
        key={i}
        pointerEvents="none"
        style={[
          styles.tick,
          {
            left: tickRatio * width - 1,
            backgroundColor: isActive
              ? colors.primary
              : isZero
              ? colors.foreground
              : colors.border,
            height: isZero || isActive ? 14 : 8,
            top: isZero || isActive ? 13 : 16,
            width: isActive ? 3 : 2,
          },
        ]}
      />,
    );
  }

  return (
    <View
      style={styles.container}
      onLayout={onLayout}
      onStartShouldSetResponder={() => true}
      onResponderRelease={handlePress}
      {...responder.panHandlers}
    >
      <View
        style={[styles.track, { backgroundColor: colors.border }]}
        pointerEvents="none"
      />
      <View
        style={[
          styles.fill,
          {
            backgroundColor: colors.primary,
            left: Math.min(thumbX, width / 2),
            width: Math.abs(thumbX - width / 2),
          },
        ]}
        pointerEvents="none"
      />
      {ticks}
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            left: thumbX - 14,
            backgroundColor: colors.card,
            borderColor: colors.primary,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 44,
    justifyContent: "center",
    position: "relative",
  },
  track: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 21,
    height: 4,
    borderRadius: 2,
  },
  fill: {
    position: "absolute",
    top: 21,
    height: 4,
    borderRadius: 2,
  },
  tick: {
    position: "absolute",
    borderRadius: 1,
  },
  thumb: {
    position: "absolute",
    top: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
