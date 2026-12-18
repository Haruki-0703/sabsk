import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => void store.set(k, v),
    removeItem: async (k: string) => void store.delete(k),
  },
}));

import { PAYMENT_HISTORY_KEY, settleDuePayments } from "../lib/payments";
import type { Subscription } from "../types/subscription";

function sub(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: "s1",
    name: "Netflix",
    amount: 1490,
    currency: "JPY",
    cycle: "monthly",
    nextBillingDate: new Date(2025, 0, 10).toISOString(),
    category: "video",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const history = () => JSON.parse(store.get(PAYMENT_HISTORY_KEY) ?? "[]");

describe("settleDuePayments", () => {
  beforeEach(() => store.clear());

  it("does nothing when nothing is due", async () => {
    const list = [sub()];
    const r = await settleDuePayments(list, new Date(2025, 0, 9));
    expect(r.changed).toBe(false);
    expect(r.list).toBe(list);
    expect(store.has(PAYMENT_HISTORY_KEY)).toBe(false);
  });

  it("records one payment and advances to next month", async () => {
    const r = await settleDuePayments([sub()], new Date(2025, 0, 15));
    expect(r.changed).toBe(true);
    expect(history()).toHaveLength(1);
    expect(history()[0]).toMatchObject({ subscriptionId: "s1", amount: 1490, status: "paid" });
    const next = new Date(r.list[0].nextBillingDate);
    expect([next.getMonth(), next.getDate()]).toEqual([1, 10]);
  });

  it("catches up on every missed cycle", async () => {
    const r = await settleDuePayments([sub()], new Date(2025, 3, 15)); // Jan, Feb, Mar, Apr
    expect(history()).toHaveLength(4);
    const next = new Date(r.list[0].nextBillingDate);
    expect([next.getMonth(), next.getDate()]).toEqual([4, 10]);
  });

  it("is idempotent and does not duplicate existing records", async () => {
    const now = new Date(2025, 0, 15);
    const first = await settleDuePayments([sub()], now);
    await settleDuePayments([sub()], now); // same stale input again
    expect(history()).toHaveLength(1);
    const again = await settleDuePayments(first.list, now);
    expect(again.changed).toBe(false);
  });

  it("ignores subscriptions with an invalid date", async () => {
    const r = await settleDuePayments([sub({ nextBillingDate: "not-a-date" })], new Date());
    expect(r.changed).toBe(false);
  });

  it("caps catch-up so a very old date cannot loop forever", async () => {
    await settleDuePayments(
      [sub({ cycle: "weekly", nextBillingDate: new Date(1990, 0, 1).toISOString() })],
      new Date(2025, 0, 1),
    );
    expect(history().length).toBe(120);
  });
});
