import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { useLibrary } from "@/hooks/useLibrary";

type Props = {
  visible: boolean;
  onClose: () => void;
  content: string;
};

export function SaveSongModal({ visible, onClose, content }: Props) {
  const colors = useColors();
  const { saveSong } = useLibrary();
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await saveSong(title, content);
      if (Platform.OS !== "web")
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTitle("");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setTitle("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <View style={styles.header}>
            <View
              style={[
                styles.iconBubble,
                { backgroundColor: colors.accent },
              ]}
            >
              <Feather name="save" size={20} color={colors.accentForeground} />
            </View>
            <Text style={[styles.title, { color: colors.foreground }]}>
              Save Song
            </Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Give your song a name to save it to your library.
            </Text>
          </View>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Song title"
            placeholderTextColor={colors.mutedForeground}
            autoFocus
            style={[
              styles.input,
              {
                color: colors.foreground,
                borderColor: colors.border,
                backgroundColor: colors.background,
                borderRadius: colors.radius,
              },
            ]}
            onSubmitEditing={handleSave}
            returnKeyType="done"
          />
          <View style={styles.actions}>
            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.secondary,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={[styles.btnText, { color: colors.secondaryForeground }]}
              >
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={!title.trim() || saving}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.primary,
                  borderRadius: colors.radius,
                  opacity: !title.trim() || saving ? 0.5 : pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[styles.btnText, { color: colors.primaryForeground }]}
              >
                Save
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  sheet: {
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {
    alignItems: "center",
    marginBottom: 16,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    textAlign: "center",
  },
  input: {
    height: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
