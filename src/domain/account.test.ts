import { describe, expect, it } from "vitest";
import { jane, john } from "@/test/fixtures";
import { accountLabel, generateOwnerId, hasAccountIn, isAccount, OWNER_ID_PATTERN } from "./account";

describe("accountLabel", () => {
  it("identifies an account by owner id, name and currency", () => {
    expect(accountLabel(john)).toBe("John Doe · 583920475 · USD");
  });
});

describe("OWNER_ID_PATTERN", () => {
  it("accepts exactly nine digits, leading zeros included", () => {
    expect(OWNER_ID_PATTERN.test("583920475")).toBe(true);
    expect(OWNER_ID_PATTERN.test("012345678")).toBe(true);
  });

  it("rejects anything else", () => {
    for (const value of ["", "12345678", "1234567890", "12345678a", " 123456789", "123 456 789"]) {
      expect(OWNER_ID_PATTERN.test(value), JSON.stringify(value)).toBe(false);
    }
  });
});

describe("hasAccountIn", () => {
  it("is true only when the owner already holds an account in that currency", () => {
    expect(hasAccountIn([john, jane], john.ownerId, "USD")).toBe(true);
    expect(hasAccountIn([john, jane], john.ownerId, "EUR")).toBe(false);
    expect(hasAccountIn([john, jane], "000000000", "USD")).toBe(false);
  });

  it("ignores the account being edited", () => {
    expect(hasAccountIn([john, jane], john.ownerId, "USD", john.id)).toBe(false);
    expect(hasAccountIn([john, jane], jane.ownerId, "EUR", john.id)).toBe(true);
  });
});

describe("generateOwnerId", () => {
  it("returns nine digits", () => {
    for (let i = 0; i < 50; i++) {
      expect(generateOwnerId([], Math.random)).toMatch(OWNER_ID_PATTERN);
    }
  });

  it("pads small numbers with leading zeros", () => {
    expect(generateOwnerId([], () => 0.000000042)).toBe("000000042");
  });

  it("draws again while the id is taken", () => {
    const draws = [0.583920475, 0.19475268, 0.123456789];
    const random = () => draws.shift() ?? 0;

    expect(generateOwnerId([john.ownerId, jane.ownerId], random)).toBe("123456789");
  });
});

describe("isAccount", () => {
  const transfer = {
    id: "t1",
    type: "debit",
    amount: 1190,
    exchange: { amount: 1000, currency: "EUR", rate: 1.19 },
    balanceAfter: 149000,
    counterparty: "Jane Doe · 194752680 · EUR",
    counterpartyId: "2",
    label: "Rent",
    date: "2026-03-15T10:30:00.000Z",
  };

  it("accepts an account, with or without history", () => {
    expect(isAccount(john)).toBe(true);
    expect(
      isAccount({
        ...john,
        transactions: [transfer, { ...transfer, counterparty: null, counterpartyId: null, exchange: null }],
      }),
    ).toBe(true);
  });

  it.each([
    ["nothing", null],
    ["a string", "account"],
    ["an account without history", { ...john, transactions: undefined }],
    ["a balance that is not a whole number of cents", { ...john, balance: "1500" }],
    ["a numeric owner id", { ...john, ownerId: 583920475 }],
    ["a currency the bank does not know", { ...john, currency: "XYZ" }],
    ["a last change that is not a date", { ...john, updatedAt: "yesterday" }],
    ["a history entry that is not an operation", { ...john, transactions: [null] }],
    [
      "an operation ordered in an unknown currency",
      { ...john, transactions: [{ ...transfer, exchange: { ...transfer.exchange, currency: "XYZ" } }] },
    ],
    [
      "an operation with a zero rate",
      { ...john, transactions: [{ ...transfer, exchange: { ...transfer.exchange, rate: 0 } }] },
    ],
    ["an operation without its exchange", { ...john, transactions: [{ ...transfer, exchange: undefined }] }],
    ["an operation without a date", { ...john, transactions: [{ ...transfer, date: undefined }] }],
    ["an operation of an unknown type", { ...john, transactions: [{ ...transfer, type: "refund" }] }],
  ])("refuses %s", (_case, value) => {
    expect(isAccount(value)).toBe(false);
  });
});
