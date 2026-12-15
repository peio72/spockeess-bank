import type { Cents } from "./money";

export const CURRENCIES = ["USD", "EUR", "DKK", "AUD", "CHF", "RUB"] as const;

export type Currency = (typeof CURRENCIES)[number];

/**
 * Mock rates: how many ten-thousandths of each currency one US dollar buys.
 * A single table around a pivot currency keeps every cross rate consistent,
 * which a full currency-by-currency matrix cannot guarantee. The rates are
 * integers so that a conversion is exact until its one rounding to the cent.
 */
const UNITS_PER_USD: Record<Currency, bigint> = {
  USD: 10_000n,
  EUR: 8_400n,
  DKK: 63_000n,
  AUD: 13_000n,
  CHF: 9_100n,
  RUB: 740_000n,
};

/** How many units of `to` one unit of `from` buys. */
export function exchangeRate(from: Currency, to: Currency): number {
  return Number(UNITS_PER_USD[to]) / Number(UNITS_PER_USD[from]);
}

/** How a conversion falls on a whole cent: to the nearest (a half cent up), or always up, or always down. */
export type Rounding = "nearest" | "up" | "down";

/**
 * Converts an amount between two currencies, rounded to a whole cent.
 * Computed in integers: a rate such as 0.91 / 1.3 is 0.69999… in floating point, which would round 0.315 down.
 */
export function convert(amount: Cents, from: Currency, to: Currency, rounding: Rounding = "nearest"): Cents {
  if (from === to) return amount;
  if (amount < 0)
    return -convert(-amount, from, to, rounding === "up" ? "down" : rounding === "down" ? "up" : rounding);
  const scaled = BigInt(amount) * UNITS_PER_USD[to];
  const divisor = UNITS_PER_USD[from];
  const added = rounding === "up" ? divisor - 1n : rounding === "nearest" ? divisor / 2n : 0n;
  return Number((scaled + added) / divisor);
}
