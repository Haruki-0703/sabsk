import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import { settleDuePayments } from "@/lib/payments";
import { syncNotifications } from "@/lib/notifications";
import { updateWidgetData } from "@/lib/widget-data";
import { Subscription, generateId, toMonthlyAmount } from "@/types/subscription";

const STORAGE_KEY = "subscriptions";

export function useSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSubscriptions = useCallback(async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: Subscription[] = data ? JSON.parse(data) : [];
      const { list, changed } = await settleDuePayments(parsed);
      if (changed) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      }
      setSubscriptions(list);
      if (changed) {
        updateWidgetData().catch(() => {});
      }
      syncNotifications(list);
    } catch (error) {
      console.error("Failed to load subscriptions:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  // データ保存
  const saveSubscriptions = async (newSubscriptions: Subscription[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newSubscriptions));
      setSubscriptions(newSubscriptions);
      updateWidgetData().catch(() => {});
      syncNotifications(newSubscriptions);
    } catch (error) {
      console.error("Failed to save subscriptions:", error);
    }
  };

  // サブスク追加
  const addSubscription = useCallback(async (
    data: Omit<Subscription, "id" | "createdAt" | "updatedAt">
  ) => {
    const now = new Date().toISOString();
    const newSubscription: Subscription = {
      ...data,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    const newList = [...subscriptions, newSubscription];
    await saveSubscriptions(newList);
    return newSubscription;
  }, [subscriptions]);

  // サブスク更新
  const updateSubscription = useCallback(async (
    id: string,
    data: Partial<Omit<Subscription, "id" | "createdAt">>
  ) => {
    const newList = subscriptions.map((sub) =>
      sub.id === id
        ? { ...sub, ...data, updatedAt: new Date().toISOString() }
        : sub
    );
    await saveSubscriptions(newList);
  }, [subscriptions]);

  // サブスク削除
  const deleteSubscription = useCallback(async (id: string) => {
    const newList = subscriptions.filter((sub) => sub.id !== id);
    await saveSubscriptions(newList);
  }, [subscriptions]);

  // 月額合計計算
  const monthlyTotal = subscriptions.reduce((total, sub) => {
    return total + toMonthlyAmount(sub.amount, sub.cycle);
  }, 0);

  // 年額合計計算
  const yearlyTotal = monthlyTotal * 12;

  // IDでサブスク取得
  const getSubscriptionById = useCallback((id: string) => {
    return subscriptions.find((sub) => sub.id === id);
  }, [subscriptions]);

  return {
    subscriptions,
    loading,
    monthlyTotal,
    yearlyTotal,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    getSubscriptionById,
    reload: loadSubscriptions,
  };
}
