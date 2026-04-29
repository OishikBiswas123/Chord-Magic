import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Rect, Text as SvgText } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

export type ChordShape = {
  name: string;
  /** Frets per string from low-E (index 0) to high-E (index 5). -1 = muted, 0 = open. Absolute fret numbers. */
  frets: number[];
  /** Optional finger numbers (1-4); 0 means none. Same indexing as frets. */
  fingers?: number[];
  /** First displayed fret in the diagram window. Default 1 (shows the nut). Use higher values for barre chords up the neck. */
  baseFret?: number;
};

type Props = {
  shape: ChordShape;
  width?: number;
  height?: number;
};

export function ChordDiagram({ shape, width = 110, height = 130 }: Props) {
  const colors = useColors();
  const stringCount = 6;
  const fretCount = 4;
  const baseFret = shape.baseFret ?? 1;
  const showNut = baseFret === 1;
  const padX = 12;
  const padTop = 22;
  const padBottom = 8;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;
  const stringSpacing = innerW / (stringCount - 1);
  const fretSpacing = innerH / fretCount;

  const fingerColor = colors.primary;
  const lineColor = colors.foreground;
  const mutedColor = colors.mutedForeground;

  return (
    <View style={{ width, alignItems: "center" }}>
      <Svg width={width} height={height}>
        {/* Top markers (open / muted) */}
        {shape.frets.map((f, i) => {
          const x = padX + i * stringSpacing;
          if (f === -1) {
            return (
              <SvgText
                key={`m-${i}`}
                x={x}
                y={padTop - 8}
                fill={mutedColor}
                fontSize={11}
                fontWeight="700"
                textAnchor="middle"
              >
                ×
              </SvgText>
            );
          }
          if (f === 0) {
            return (
              <Circle
                key={`o-${i}`}
                cx={x}
                cy={padTop - 8}
                r={3.5}
                fill="none"
                stroke={lineColor}
                strokeWidth={1.4}
              />
            );
          }
          return null;
        })}

        {/* Nut (only when displayed window starts at fret 1) */}
        {showNut ? (
          <Rect
            x={padX - 1}
            y={padTop - 1}
            width={innerW + 2}
            height={3}
            fill={lineColor}
          />
        ) : (
          <Line
            x1={padX}
            y1={padTop}
            x2={padX + innerW}
            y2={padTop}
            stroke={mutedColor}
            strokeWidth={0.8}
          />
        )}

        {/* Base fret label (e.g. "3fr") for higher-position shapes */}
        {!showNut && (
          <SvgText
            x={padX + innerW + 4}
            y={padTop + fretSpacing * 0.7}
            fill={mutedColor}
            fontSize={9}
            fontWeight="700"
            textAnchor="start"
          >
            {`${baseFret}fr`}
          </SvgText>
        )}

        {/* Frets */}
        {Array.from({ length: fretCount }).map((_, i) => (
          <Line
            key={`f-${i}`}
            x1={padX}
            y1={padTop + (i + 1) * fretSpacing}
            x2={padX + innerW}
            y2={padTop + (i + 1) * fretSpacing}
            stroke={mutedColor}
            strokeWidth={0.8}
          />
        ))}

        {/* Strings */}
        {Array.from({ length: stringCount }).map((_, i) => (
          <Line
            key={`s-${i}`}
            x1={padX + i * stringSpacing}
            y1={padTop}
            x2={padX + i * stringSpacing}
            y2={padTop + innerH}
            stroke={mutedColor}
            strokeWidth={0.8}
          />
        ))}

        {/* Finger dots */}
        {shape.frets.map((f, i) => {
          if (f <= 0) return null;
          const relative = f - baseFret + 1;
          if (relative < 1 || relative > fretCount) return null;
          const x = padX + i * stringSpacing;
          const y = padTop + (relative - 0.5) * fretSpacing;
          const finger = shape.fingers?.[i];
          return (
            <React.Fragment key={`d-${i}`}>
              <Circle cx={x} cy={y} r={8} fill={fingerColor} />
              {finger ? (
                <SvgText
                  x={x}
                  y={y + 4}
                  fill={colors.primaryForeground}
                  fontSize={10}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {String(finger)}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
      <Text style={[styles.name, { color: colors.foreground }]}>
        {shape.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  name: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});
