import type { Currency } from "@/domain/currency";
import type { Cents } from "@/domain/money";

// Display only: the domain computes in cents, this module decides how they read on screen.
// One en-US locale for amounts and dates, so a page never mixes two conventions.
const amountFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Significant digits, not decimals: 1 RUB is 0.0135135 USD, and four decimals would drift on a large amount.
const rateFormat = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 });
// One time zone, named on screen: the server and the browser format alike, wherever each one runs.
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
  timeZone: "UTC",
});

/** 150000 -> "1,500.00" */
export function formatAmount(cents: Cents): string {
  return amountFormat.format(cents / 100);
}

/** 150000, "USD" -> "1,500.00 USD" */
export function formatMoney(amount: Cents, currency: Currency): string {
  return `${formatAmount(amount)} ${currency}`;
}

/** "2026-03-15T10:30:00.000Z" -> "Mar 15, 2026, 10:30 UTC" */
export function formatDateTime(iso: string): string {
  return `${dateTimeFormat.format(new Date(iso))} UTC`;
}

/** 1.1904762, "EUR", "USD" -> "1 EUR = 1.19048 USD" */
export function formatRate(rate: number, from: Currency, to: Currency): string {
  return `1 ${from} = ${rateFormat.format(rate)} ${to}`;
}
