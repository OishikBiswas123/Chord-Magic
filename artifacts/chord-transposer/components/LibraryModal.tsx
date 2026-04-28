import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { Song, useLibrary } from "@/hooks/useLibrary";

type Props = {
  visible: boolean;
  onClose: () => void;
  onLoad: (song: Song) => void;
};

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function LibraryModal({ visible, onClose, onLoad }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { songs, deleteSong } = useLibrary();

  const handleDelete = (song: Song) => {
    if (Platform.OS === "web") {
      if (confirm(`Delete "${song.title}"?`)) {
        deleteSong(song.id);
      }
      return;
    }
    Alert.alert("Delete song", `Delete "${song.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteSong(song.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const handleLoad = (song: Song) => {
    if (Platform.OS !== "web")
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLoad(song);
    onClose();
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            {
              borderBottomColor: colors.border,
              paddingTop: Math.max(insets.top, webTopInset) + 12,
            },
          ]}
        >
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Library
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={({ pressed }) => [
              styles.closeBtn,
              {
                backgroundColor: colors.secondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Feather name="x" size={20} color={colors.secondaryForeground} />
          </Pressable>
        </View>

        <FlatList
          data={songs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: Math.max(insets.bottom, webBottomInset) + 24,
            gap: 10,
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View
                style={[
                  styles.emptyBubble,
                  { backgroundColor: colors.accent },
                ]}
              >
                <Feather
                  name="music"
                  size={28}
                  color={colors.accentForeground}
                />
              </View>
              <Text
                style={[styles.emptyTitle, { color: colors.foreground }]}
              >
                No saved songs yet
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  { color: colors.mutedForeground },
                ]}
              >
                Songs you save will appear here.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleLoad(item)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.cardTitle, { color: colors.foreground }]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    styles.cardPreview,
                    { color: colors.mutedForeground },
                  ]}
                  numberOfLines={2}
                >
                  {item.content.replace(/\s+/g, " ").trim().slice(0, 80) ||
                    "(empty)"}
                </Text>
                <Text
                  style={[
                    styles.cardDate,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {formatDate(item.createdAt)}
                </Text>
              </View>
              <Pressable
                onPress={() => handleDelete(item)}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  { opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Feather
                  name="trash-2"
                  size={18}
                  color={colors.destructive}
                />
              </Pressable>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    flexDirection: "row",
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  cardPreview: {
    fontSize: 13,
    marginBottom: 6,
  },
  cardDate: {
    fontSize: 11,
    fontWeight: "500",
  },
  deleteBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    paddingTop: 80,
    alignItems: "center",
  },
  emptyBubble: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
  },
});
