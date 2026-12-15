/**
 * Amounts are integers in minor units (cents), never floats: 0.1 + 0.2 is not
 * 0.3 in binary floating point, and a bank cannot afford that drift.
 * Every supported currency has two decimals.
 */
export type Cents = number;

/**
 * The largest amount the bank holds or moves: 9,999,999,999,999.99, well within the integers JavaScript
 * counts exactly. An amount field takes as many digits, so any balance the bank holds can be typed.
 */
export const MAX_CENTS: Cents = 999_999_999_999_999;
const MAX_DIGITS = String(MAX_CENTS).length;

/**
 * Reads what was typed in an amount field like an ATM keypad: only the digits
 * count and the last two are the cents, so "1", "12", "123" give 0.01, 0.12, 1.23.
 */
export function parseAmountInput(input: string): Cents {
  const digits = input.replace(/\D/g, "").slice(0, MAX_DIGITS);
  return digits === "" ? 0 : Number(digits);
}

/** Characters that may surround or group an amount without changing it: spaces, apostrophes, a currency. */
const DECORATION = /[\s'’]|^(?:[A-Za-z]{3}|[$€£])|(?:[A-Za-z]{3}|[$€£])$/g;

/**
 * Reads a pasted amount as written ("12.5", "1,000", "1.234,56"), not as keypad digits.
 * A final "." or "," followed by one or two digits is the decimal separator; the integer part may
 * be grouped by threes with the other one. Anything else (a sign, a date, a third decimal) is not
 * an amount the field can take: undefined, as when it is longer than the field accepts.
 */
export function parsePastedAmount(text: string): Cents | undefined {
  // A trailing separator is punctuation, as in an amount copied from a sentence.
  const cleaned = text.replace(DECORATION, "").replace(/[.,]$/, "");
  const match = /^(\d*(?:[.,]\d{3})*)(?:([.,])(\d{1,2}))?$/.exec(cleaned);
  if (!match || cleaned === "") return undefined;
  const [, integer = "", decimalSeparator, decimals = ""] = match;

  const grouped = /[.,]/.test(integer);
  // Groups of three after a first group of one to three digits, all with the same separator,
  // which is not the decimal one: "1.234,56" is an amount, "0.001" and "1,234,56" are not.
  if (
    grouped &&
    (!/^[1-9]\d{0,2}(?:([.,])\d{3})(?:\1\d{3})*$/.test(integer) || integer.includes(decimalSeparator ?? "-"))
  ) {
    return undefined;
  }

  const digits = `${integer.replace(/\D/g, "")}${decimals.padEnd(2, "0")}`.replace(/^0+(?=\d)/, "");
  return digits.length > MAX_DIGITS ? undefined : Number(digits);
}
