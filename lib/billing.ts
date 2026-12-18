import { BillingCycle } from "@/types/subscription";

/** 請求サイクル1回分だけ日付を進める */
export function advanceBillingDate(date: Date, cycle: BillingCycle): Date {
  const next = new Date(date);
  switch (cycle) {
    case "weekly":
      next.setDate(next.getDate() + 7);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + 1);
      break;
    case "monthly":
    default: {
      // 31日→翌月末などの繰り上がりを防ぐ
      const day = next.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + 1);
      const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      next.setDate(Math.min(day, lastDay));
    }
  }
  return next;
}
