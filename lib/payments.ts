import AsyncStorage from "@react-native-async-storage/async-storage";

import { advanceBillingDate } from "@/lib/billing";
import { PaymentHistory } from "@/types/payment-history";
import { Subscription } from "@/types/subscription";

export const PAYMENT_HISTORY_KEY = "@subsk_payment_history";
const MAX_CATCH_UP = 120; // 長期間未起動でも無限ループしないための上限

/**
 * 請求日を過ぎたサブスクについて支払い履歴を記録し、次回請求日を進める。
 * 変更がなければ changed=false を返す。
 */
export async function settleDuePayments(
  list: Subscription[],
  now: Date = new Date(),
): Promise<{ list: Subscription[]; changed: boolean }> {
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

