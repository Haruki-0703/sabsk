import { describe, expect, it } from "vitest";
import { advanceBillingDate } from "../lib/billing";

describe("advanceBillingDate", () => {
  it("adds a week", () => {
    const d = advanceBillingDate(new Date(2025, 0, 1), "weekly");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2025, 0, 8]);
  });

  it("clamps month-end for monthly cycles", () => {
    const d = advanceBillingDate(new Date(2025, 0, 31), "monthly");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2025, 1, 28]);
  });

  it("rolls over the year for monthly cycles", () => {
    const d = advanceBillingDate(new Date(2025, 11, 15), "monthly");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 0, 15]);
  });

  it("adds a year", () => {
    const d = advanceBillingDate(new Date(2025, 5, 10), "yearly");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 5, 10]);
  });
});

import { readFileSync } from "node:fs";
import { version as APP_VERSION } from "../constants/version.json";

describe("app version", () => {
  it("is semver and referenced by app.config.ts", () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(readFileSync("app.config.ts", "utf8")).toContain("constants/version.json");
  });
});
