import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { Subscription } from "@/types/subscription";

export const NOTIFICATION_SETTINGS_KEY = "notification_settings";
const SUBSCRIPTIONS_KEY = "subscriptions";

/**
 * 保存済みの設定とサブスクを読み、請求日前の通知を作り直す。
 * Web・権限なし・無効設定の場合は何もしない。
 */
export async function syncNotifications(subscriptions?: Subscription[]): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const rawSettings = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    const settings = rawSettings ? JSON.parse(rawSettings) : { enabled: true, daysBefore: 1 };

    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!settings.enabled) return;

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") return;

    let subs = subscriptions;
    if (!subs) {
      const raw = await AsyncStorage.getItem(SUBSCRIPTIONS_KEY);
      subs = raw ? (JSON.parse(raw) as Subscription[]) : [];
    }

    const now = new Date();
    for (const sub of subs) {
      const when = new Date(sub.nextBillingDate);
      when.setDate(when.getDate() - settings.daysBefore);
      if (when <= now) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `subscription-${sub.id}`,
        content: {
          title: "📅 サブスク請求日のお知らせ",
          body: `${sub.name}の請求日が${settings.daysBefore === 0 ? "今日" : `${settings.daysBefore}日後`}です`,
          data: { subscriptionId: sub.id },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
    }
  } catch (error) {
    console.error("Failed to sync notifications:", error);
  }
}
