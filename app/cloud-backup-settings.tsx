import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useThemeColor } from "@/hooks/use-theme-color";
import {
  exportBackupData,
  generateBackupJSON,
  importBackupData,
  parseBackupJSON,
} from "@/lib/cloud-backup";
import { syncNotifications } from "@/lib/notifications";
import { updateWidgetData } from "@/lib/widget-data";

/**
 * バックアップと復元。
 * サーバー連携は行わず、JSONの書き出し（共有）と貼り付けによる復元で
 * 機種変更時などにデータを移行できるようにする。
 */
export default function BackupSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const textSecondary = useThemeColor({}, "textSecondary");
  const cardBackground = useThemeColor({}, "cardBackground");
  const text = useThemeColor({}, "text");
  const tint = Colors[colorScheme ?? "light"].tint;

  const [importText, setImportText] = useState("");
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    try {
      setBusy(true);
      const subs = JSON.parse((await AsyncStorage.getItem("subscriptions")) ?? "[]");
      const history = JSON.parse((await AsyncStorage.getItem("@subsk_payment_history")) ?? "[]");
      const data = await exportBackupData(subs, history);
      await Share.share({ message: generateBackupJSON(data), title: "SubscK バックアップ" });
    } catch (error) {
      console.error("Export failed:", error);
      Alert.alert("エラー", "バックアップの書き出しに失敗しました。");
    } finally {
      setBusy(false);
    }
  };

  const runImport = async () => {
    try {
      setBusy(true);
      const data = parseBackupJSON(importText.trim());
      if (!Array.isArray(data.subscriptions) || !Array.isArray(data.paymentHistory)) {
        throw new Error("Invalid backup format");
      }
      await importBackupData(data);
      await updateWidgetData().catch(() => {});
      await syncNotifications();
      setImportText("");
      Alert.alert("復元しました", `${data.subscriptions.length}件のサブスクを復元しました。`, [
        { text: "OK", onPress: () => router.replace("/(tabs)") },
      ]);
    } catch {
      Alert.alert("エラー", "バックアップデータの形式が正しくありません。");
    } finally {
      setBusy(false);
    }
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    Alert.alert("復元の確認", "現在のデータはバックアップの内容で置き換えられます。よろしいですか？", [
      { text: "キャンセル", style: "cancel" },
      { text: "復元する", style: "destructive", onPress: runImport },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={tint} />
        </Pressable>
        <ThemedText style={styles.title}>バックアップと復元</ThemedText>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={[styles.card, { backgroundColor: cardBackground }]}>
          <ThemedText style={styles.cardTitle}>書き出し</ThemedText>
          <ThemedText style={[styles.body, { color: textSecondary }]}>
            サブスクと支払い履歴をテキストとして書き出します。メモやファイルアプリなどに保存してください。
          </ThemedText>
          <Pressable
            onPress={handleExport}
            disabled={busy}
            style={[styles.button, { backgroundColor: tint, opacity: busy ? 0.6 : 1 }]}
          >
            <ThemedText style={styles.buttonText}>バックアップを書き出す</ThemedText>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: cardBackground }]}>
          <ThemedText style={styles.cardTitle}>復元</ThemedText>
          <ThemedText style={[styles.body, { color: textSecondary }]}>
            書き出したバックアップを下に貼り付けて復元します。現在のデータは置き換えられます。
          </ThemedText>
          <TextInput
            value={importText}
            onChangeText={setImportText}
            multiline
            placeholder="バックアップデータを貼り付け"
            placeholderTextColor={textSecondary}
            style={[styles.input, { color: text, borderColor: textSecondary }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Pressable
            onPress={handleImport}
            disabled={busy || !importText.trim()}
            style={[
              styles.button,
              { backgroundColor: tint, opacity: busy || !importText.trim() ? 0.4 : 1 },
            ]}
          >
            <ThemedText style={styles.buttonText}>復元する</ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backButton: { width: 44, height: 44, justifyContent: "center" },
  spacer: { width: 44 },
  title: { fontSize: 20, lineHeight: 25, fontWeight: "600" },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 48 },
  card: { borderRadius: 18, padding: 16, gap: 12 },
  cardTitle: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  body: { fontSize: 15, lineHeight: 21 },
  input: {
    minHeight: 120,
    maxHeight: 240,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    textAlignVertical: "top",
  },
  button: {
    minHeight: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontSize: 17, lineHeight: 22, fontWeight: "600" },
});
