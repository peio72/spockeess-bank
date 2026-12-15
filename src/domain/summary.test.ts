import { describe, expect, it } from "vitest";
import { jane, john, testContext } from "@/test/fixtures";
import type { Account } from "./account";
import { type TransferRequest, transferFunds, updateAccount } from "./bank";
import { summarize } from "./summary";

function applied(accounts: readonly Account[], ...steps: ((accounts: readonly Account[]) => Account[])[]) {
  return steps.reduce<readonly Account[]>((current, step) => step(current), accounts);
}

const transfer =
  (request: Omit<TransferRequest, "currency"> & { currency?: TransferRequest["currency"] }, now: string) =>
  (accounts: readonly Account[]) => {
    const result = transferFunds(accounts, { currency: "USD", ...request }, testContext(now));
    if (!result.ok) throw new Error(result.error);
    return result.value;
  };

describe("summarize", () => {
  it("counts the accounts and converts every balance to the reporting currency", () => {
    const summary = summarize([john, jane, { ...john, id: "3", ownerId: "000000003", balance: 0 }], "USD");

    expect(summary.accounts).toBe(3);
    // 1,500.00 USD + 2,000.00 EUR at 0.84 EUR per dollar.
    expect(summary.totalAssets).toBe(150000 + 238095);
  });

  it("splits the assets by currency, largest share first", () => {
    const { holdings } = summarize([john, jane], "USD");

    expect(holdings.map(({ currency, accounts, balance }) => ({ currency, accounts, balance }))).toEqual([
      { currency: "EUR", accounts: 1, balance: 200000 },
      { currency: "USD", accounts: 1, balance: 150000 },
    ]);
    expect(holdings[0]?.share).toBeCloseTo(238095 / 388095);
    expect(holdings.reduce((total, holding) => total + holding.share, 0)).toBeCloseTo(1);
  });

  it("lists each transfer once, newest first, and leaves balance adjustments out", () => {
    const accounts = applied(
      [john, jane],
      transfer({ fromId: "1", toId: "2", amount: 1000, label: "Older" }, "2026-03-01T00:00:00.000Z"),
      transfer({ fromId: "2", toId: "1", amount: 2000, label: "Newer" }, "2026-03-02T00:00:00.000Z"),
      (current) => {
        const result = updateAccount(
          current,
          "1",
          // A new balance is made from the one the account has now, after the two transfers.
          { ...john, balance: 1, expectedBalance: current.find((account) => account.id === "1")?.balance ?? 0 },
          testContext(),
        );
        if (!result.ok) throw new Error(result.error);
        return result.value;
      },
    );

    const summary = summarize(accounts, "USD");

    expect(summary.transfers).toBe(2);
    // 10.00 USD, and 20.00 USD.
    expect(summary.transferred).toBe(3000);
    expect(summary.recentTransfers.map((recent) => [recent.label, recent.fromAccountId, recent.to])).toEqual([
      ["Newer", "2", "John Doe · 583920475 · USD"],
      ["Older", "1", "Jane Doe · 194752680 · EUR"],
    ]);
  });

  it("shows a transfer as ordered, and counts what the paying account lost", () => {
    const accounts = applied(
      [john, jane],
      transfer({ fromId: "1", toId: "2", amount: 10000, currency: "EUR", label: "Rent" }, "2026-03-01T00:00:00.000Z"),
    );

    const summary = summarize(accounts, "USD");

    expect(summary.recentTransfers[0]).toMatchObject({ amount: 10000, currency: "EUR" });
    // 100.00 EUR left John's USD account as 119.05 USD.
    expect(summary.transferred).toBe(11905);
  });

  it("leads to the account that was paid while it exists", () => {
    const accounts = applied(
      [john, jane],
      transfer({ fromId: "1", toId: "2", amount: 10000, label: "Rent" }, "2026-03-01T00:00:00.000Z"),
    );

    expect(summarize(accounts, "USD").recentTransfers[0]).toMatchObject({ toAccountId: "2" });
    const withoutJane = accounts.filter((account) => account.id !== "2");
    expect(summarize(withoutJane, "USD").recentTransfers[0]).toMatchObject({
      toAccountId: null,
      to: "Jane Doe · 194752680 · EUR",
    });
  });

  it("keeps only the most recent transfers", () => {
    const steps = [1, 2, 3].map((day) =>
      transfer({ fromId: "1", toId: "2", amount: 100, label: `Day ${day}` }, `2026-03-0${day}T00:00:00.000Z`),
    );

    const summary = summarize(applied([john, jane], ...steps), "USD", 2);

    expect(summary.transfers).toBe(3);
    expect(summary.recentTransfers.map((recent) => recent.label)).toEqual(["Day 3", "Day 2"]);
  });

  it("summarizes an empty bank without dividing by zero", () => {
    expect(summarize([], "USD")).toEqual({
      accounts: 0,
      transfers: 0,
      transferred: 0,
      totalAssets: 0,
      holdings: [],
      recentTransfers: [],
    });
    expect(summarize([{ ...john, balance: 0 }], "USD").holdings[0]?.share).toBe(0);
  });
});
