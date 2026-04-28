import React, { useMemo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { Notation, parseAndTranspose } from "@/lib/chordParser";

const MONO = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
})!;

type Props = {
  text: string;
  offset: number;
  notation: Notation;
};

function ChordOutputBase({ text, offset, notation }: Props) {
  const colors = useColors();

  const parsed = useMemo(
    () => parseAndTranspose(text, offset, notation),
    [text, offset, notation],
  );

  if (!text.trim()) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Please paste chords first
        </Text>
      </View>
    );
  }

  if (parsed.chordCount === 0) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          No valid chords found
        </Text>
      </View>
    );
  }

  return (
    <View>
      {parsed.lines.map((line, i) => (
        <View key={i} style={styles.line}>
          {line.segments.length === 0 ? (
            <Text
              style={[
                styles.text,
                { color: colors.foreground, fontFamily: MONO },
              ]}
            >
              {" "}
            </Text>
          ) : (
            <Text
              style={[
                styles.text,
                { color: colors.foreground, fontFamily: MONO },
              ]}
            >
              {line.segments.map((seg, j) =>
                seg.type === "chord" ? (
                  <Text
                    key={j}
                    style={[
                      styles.chord,
                      { color: colors.chord, fontFamily: MONO },
                    ]}
                  >
                    {seg.value}
                  </Text>
                ) : (
                  <Text key={j} style={{ fontFamily: MONO }}>
                    {seg.value}
                  </Text>
                ),
              )}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

export const ChordOutput = React.memo(ChordOutputBase);

const styles = StyleSheet.create({
  line: {
    minHeight: 22,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
  },
  chord: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "700",
  },
  empty: {
    paddingVertical: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 15,
  },
});
