import { describe, expect, it } from "vitest";
import { calculatePaymentStats, groupPaymentsByMonth, groupPaymentsByYear } from "../types/payment-history";
import type { PaymentHistory } from "../types/payment-history";
import { formatCurrency, generateId, toMonthlyAmount } from "../types/subscription";
import { generateBackupJSON, parseBackupJSON } from "../lib/cloud-backup";

describe("toMonthlyAmount", () => {
  it("converts cycles to monthly", () => {
    expect(toMonthlyAmount(1200, "monthly")).toBe(1200);
    expect(toMonthlyAmount(12000, "yearly")).toBe(1000);
    expect(toMonthlyAmount(100, "weekly")).toBeCloseTo(433);
  });
});

describe("formatCurrency / generateId", () => {
  it("formats JPY without decimals", () => {
    expect(formatCurrency(1490)).toMatch(/1,490/);
    expect(formatCurrency(1490.6)).toMatch(/1,491/);
  });
  it("generates unique uuid-like ids", () => {
    const a = generateId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(generateId()).not.toBe(a);
  });
});

const pay = (date: string, amount: number): PaymentHistory => ({
  id: date,
  subscriptionId: "s",
  amount,
  currency: "JPY",
  paymentDate: date,
  billingCycle: "monthly",
  status: "paid",
  createdAt: date,
  updatedAt: date,
});

describe("payment history aggregation", () => {
  const list = [pay("2025-01-10T00:00:00Z", 1000), pay("2025-01-20T00:00:00Z", 500), pay("2025-03-10T00:00:00Z", 1000)];

  it("groups by month and year", () => {
    expect(groupPaymentsByMonth(list)).toEqual([
      { month: "2025-01", amount: 1500, count: 2 },
      { month: "2025-03", amount: 1000, count: 1 },
    ]);
    expect(groupPaymentsByYear(list)).toEqual([{ year: 2025, amount: 2500, count: 3 }]);
  });

  it("computes stats and handles empty input", () => {
    expect(calculatePaymentStats([])).toMatchObject({ totalPaid: 0, paymentCount: 0 });
    const s = calculatePaymentStats(list);
    expect(s.totalPaid).toBe(2500);
    expect(s.averageMonthly).toBeCloseTo(2500 / 3);
  });
});

describe("backup JSON", () => {
  it("round-trips", () => {
    const data = { version: "1.6.0", timestamp: "2025-01-01T00:00:00Z", subscriptions: [], paymentHistory: [] };
    expect(parseBackupJSON(generateBackupJSON(data))).toEqual(data);
  });
  it("rejects invalid input", () => {
    expect(() => parseBackupJSON("{}")).toThrow();
    expect(() => parseBackupJSON("nope")).toThrow();
  });
});
