import { describe, expect, it } from "vitest";
import { parseAmountInput } from "@/domain/money";
import { formatAmount, formatDateTime, formatMoney, formatRate } from "./format";

describe("formatAmount", () => {
  it("shows cents as units with two decimals", () => {
    expect(formatAmount(0)).toBe("0.00");
    expect(formatAmount(1)).toBe("0.01");
    expect(formatAmount(1050)).toBe("10.50");
  });

  it("groups thousands", () => {
    expect(formatAmount(150000)).toBe("1,500.00");
    expect(formatAmount(99999999999)).toBe("999,999,999.99");
    // The largest amount the bank holds, to the cent.
    expect(formatAmount(999999999999999)).toBe("9,999,999,999,999.99");
  });

  it("keeps the sign of a negative amount", () => {
    expect(formatAmount(-250)).toBe("-2.50");
  });

  it("is read back to the same cents by the amount field", () => {
    for (const cents of [0, 1, 99, 100, 123456, 99999999999]) {
      expect(parseAmountInput(formatAmount(cents))).toBe(cents);
    }
  });
});

describe("formatMoney", () => {
  it("appends the currency code", () => {
    expect(formatMoney(150000, "USD")).toBe("1,500.00 USD");
  });
});

describe("formatDateTime", () => {
  it("shows the date and a 24-hour time in UTC, named, whatever the local time zone", () => {
    // The tests run in Auckland, where this instant is 23:30.
    expect(formatDateTime("2026-03-15T10:30:00.000Z")).toBe("Mar 15, 2026, 10:30 UTC");
  });
});

describe("formatRate", () => {
  it("reads as one unit of the ordered currency, to six significant digits", () => {
    expect(formatRate(1 / 0.84, "EUR", "USD")).toBe("1 EUR = 1.19048 USD");
    expect(formatRate(1 / 74, "RUB", "USD")).toBe("1 RUB = 0.0135135 USD");
    expect(formatRate(74, "USD", "RUB")).toBe("1 USD = 74 RUB");
  });
});
