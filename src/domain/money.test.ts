import { describe, expect, it } from "vitest";
import { parseAmountInput, parsePastedAmount } from "./money";

describe("parseAmountInput", () => {
  it("reads the digits as cents, like an ATM keypad", () => {
    expect(parseAmountInput("1")).toBe(1);
    expect(parseAmountInput("12")).toBe(12);
    expect(parseAmountInput("123")).toBe(123);
  });

  it("shifts the amount when a digit is typed after a formatted value", () => {
    expect(parseAmountInput("0.001")).toBe(1);
    expect(parseAmountInput("1.235")).toBe(1235);
    expect(parseAmountInput("1,500.007")).toBe(1500007);
  });

  it("drops the last digit when it is deleted", () => {
    expect(parseAmountInput("12.3")).toBe(123);
  });

  it("ignores everything that is not a digit", () => {
    expect(parseAmountInput("1a2b,3 €")).toBe(123);
    expect(parseAmountInput("-5.00")).toBe(500);
  });

  it("is zero when there is no digit", () => {
    expect(parseAmountInput("")).toBe(0);
    expect(parseAmountInput("abc")).toBe(0);
  });

  it("refuses a sixteenth digit", () => {
    expect(parseAmountInput("9,999,999,999,999.99")).toBe(999999999999999);
    expect(parseAmountInput("9,999,999,999,999.995")).toBe(999999999999999);
  });
});

describe("parsePastedAmount", () => {
  it.each([
    ["12.5", 1250],
    ["12,50", 1250],
    ["1,000", 100000],
    ["1,000.50", 100050],
    ["1.234,56", 123456],
    ["$ 1 500.00", 150000],
    [".5", 50],
    ["7", 700],
  ])("reads %j as written", (text, cents) => {
    expect(parsePastedAmount(text)).toBe(cents);
  });

  it.each([
    ["12.50.", 1250],
    ["EUR 1'234.50", 123450],
    ["1 234,56 €", 123456],
    ["1.000.000", 100000000],
    ["0,5", 50],
  ])("reads %j as written, around its punctuation and currency", (text, cents) => {
    expect(parsePastedAmount(text)).toBe(cents);
  });

  it.each(["-12.50", "1.5e3", "2024-01-01", "1.2.3", "0.001", "1,234,56", ".", ","])(
    "refuses %j, which is not an amount the field can take",
    (text) => {
      expect(parsePastedAmount(text)).toBeUndefined();
    },
  );

  it("gives nothing for text without digits, or beyond the largest amount", () => {
    expect(parsePastedAmount("abc")).toBeUndefined();
    expect(parsePastedAmount("10,000,000,000,000.00")).toBeUndefined();
  });
});
