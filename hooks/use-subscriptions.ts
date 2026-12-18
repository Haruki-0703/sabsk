import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import { advanceBillingDate } from "@/lib/billing";
import { syncNotifications } from "@/lib/notifications";
import { updateWidgetData } from "@/lib/widget-data";
import { PaymentHistory } from "@/types/payment-history";
import { Subscription, generateId, toMonthlyAmount } from "@/types/subscription";

const STORAGE_KEY = "subscriptions";

const PAYMENT_HISTORY_KEY = "@subsk_payment_history";
const MAX_CATCH_UP = 120; // 長期間未起動でも無限ループしないための上限

/**
 * 請求日を過ぎたサブスクについて支払い履歴を記録し、次回請求日を進める。
 * 変更がなければ changed=false を返す。
 */
async function settleDuePayments(
  list: Subscription[],
): Promise<{ list: Subscription[]; changed: boolean }> {
  const now = new Date();
  const newPayments: PaymentHistory[] = [];

  const updated = list.map((sub) => {
    let due = new Date(sub.nextBillingDate);
    if (Number.isNaN(due.getTime()) || due > now) return sub;
    let count = 0;
    while (due <= now && count < MAX_CATCH_UP) {
      const stamp = due.toISOString();
      newPayments.push({
        id: `payment_${sub.id}_${stamp}`,
        subscriptionId: sub.id,
        amount: sub.amount,
        currency: sub.currency,
        paymentDate: stamp,
        billingCycle: sub.cycle,
        status: "paid",
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
      due = advanceBillingDate(due, sub.cycle);
      count++;
    }
    return { ...sub, nextBillingDate: due.toISOString(), updatedAt: now.toISOString() };
  });

  if (newPayments.length === 0) return { list, changed: false };

  const raw = await AsyncStorage.getItem(PAYMENT_HISTORY_KEY);
  const existing: PaymentHistory[] = raw ? JSON.parse(raw) : [];
  const known = new Set(existing.map((p) => p.id));
  const merged = [...existing, ...newPayments.filter((p) => !known.has(p.id))];
  await AsyncStorage.setItem(PAYMENT_HISTORY_KEY, JSON.stringify(merged));
  return { list: updated, changed: true };
}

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
