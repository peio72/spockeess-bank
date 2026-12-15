import { describe, expect, it } from "vitest";
import { currencySchema } from "./account";
import { CURRENCIES, convert } from "./currency";

describe("currencySchema", () => {
  it("knows the currencies of the rate table, and nothing else", () => {
    expect(currencySchema.safeParse("DKK").success).toBe(true);
    expect(["dkk", "XYZ", "toString", 1, null].some((value) => currencySchema.safeParse(value).success)).toBe(false);
  });
});

describe("convert", () => {
  it("returns the amount untouched within the same currency", () => {
    expect(convert(12345, "EUR", "EUR")).toBe(12345);
  });

  it("applies the rate of the pair", () => {
    // 1 USD buys 0.84 EUR and 74 RUB.
    expect(convert(10000, "USD", "EUR")).toBe(8400);
    expect(convert(10000, "USD", "RUB")).toBe(740000);
  });

  it("derives the cross rates from the dollar", () => {
    // 100 EUR = 100 / 0.84 USD = 119.05 USD
    expect(convert(10000, "EUR", "USD")).toBe(11905);
    // 100 EUR = 100 / 0.84 * 6.3 DKK = 750 DKK
    expect(convert(10000, "EUR", "DKK")).toBe(75000);
  });

  it("always returns whole cents", () => {
    for (const from of CURRENCIES) {
      for (const to of CURRENCIES) {
        expect(Number.isInteger(convert(3333, from, to)), `${from} -> ${to}`).toBe(true);
      }
    }
  });

  it("rounds to the nearest cent", () => {
    // 0.01 USD is 0.84 euro cent, which rounds up to one; 0.01 RUB is a fraction of a dollar cent, which rounds to none.
    expect(convert(1, "USD", "EUR")).toBe(1);
    expect(convert(1, "RUB", "USD")).toBe(0);
  });

  it("rounds an exact half cent up, whatever the floating-point rate says", () => {
    // 0.45 AUD is exactly 0.315 CHF (0.45 × 0.91 / 1.3).
    expect(convert(45, "AUD", "CHF")).toBe(32);
  });

  it("converts zero to zero", () => {
    expect(convert(0, "USD", "RUB")).toBe(0);
  });

  it("gets back to the starting amount, to the cent, through any other currency", () => {
    const amount = 100000;
    for (const from of CURRENCIES) {
      for (const via of CURRENCIES) {
        const back = convert(convert(amount, from, via), via, from);
        // At most the rounding of one cent of the intermediate currency.
        const tolerance = Math.max(1, Math.ceil(convert(1, via, from)));
        expect(Math.abs(back - amount), `${from} -> ${via} -> ${from}`).toBeLessThanOrEqual(tolerance);
      }
    }
  });
});
