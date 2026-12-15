import { describe, expect, it } from "vitest";
import { jane, john } from "@/test/fixtures";
import { OWNER_ID_PATTERN } from "./account";
import { SEED_ACCOUNTS } from "./seed";

describe("SEED_ACCOUNTS", () => {
  it("has 100 accounts with unique ids and owner ids", () => {
    expect(SEED_ACCOUNTS).toHaveLength(100);
    expect(new Set(SEED_ACCOUNTS.map((account) => account.id)).size).toBe(100);
    expect(new Set(SEED_ACCOUNTS.map((account) => account.ownerId)).size).toBe(100);
  });

  it("only has valid accounts", () => {
    for (const account of SEED_ACCOUNTS) {
      expect(account.ownerId, account.id).toMatch(OWNER_ID_PATTERN);
      expect(Number.isSafeInteger(account.balance) && account.balance >= 0, account.id).toBe(true);
      expect(account.firstName.trim() && account.lastName.trim(), account.id).toBeTruthy();
    }
  });

  it("keeps John and Jane Doe untouched, as fixtures for the tests", () => {
    expect(SEED_ACCOUNTS[0]).toEqual(john);
    expect(SEED_ACCOUNTS[1]).toEqual(jane);
  });

  it("has a history in which every balance follows from the previous one", () => {
    const withHistory = SEED_ACCOUNTS.filter((account) => account.transactions.length > 0);
    expect(withHistory.length).toBeGreaterThan(20);

    for (const account of withHistory) {
      // Each line moves the balance by exactly its amount, in the account currency.
      account.transactions.slice(1).forEach((transaction, index) => {
        const before = account.transactions[index]?.balanceAfter ?? Number.NaN;
        const step = transaction.type === "credit" ? transaction.amount : -transaction.amount;
        expect(transaction.balanceAfter, `${account.id} ${transaction.id}`).toBe(before + step);
      });
      expect(account.transactions.at(-1)?.balanceAfter, account.id).toBe(account.balance);
      expect(account.updatedAt, account.id).toBe(account.transactions.at(-1)?.date);
      const dates = account.transactions.map((transaction) => transaction.date);
      expect(dates, account.id).toEqual(dates.toSorted());
    }
  });

  it("covers the edge cases worth showing", () => {
    expect(SEED_ACCOUNTS.some((account) => account.balance === 0)).toBe(true);
    expect(SEED_ACCOUNTS.some((account) => account.ownerId.startsWith("0"))).toBe(true);
    expect(SEED_ACCOUNTS.some((account) => /['-]/.test(account.lastName))).toBe(true);
  });
});
