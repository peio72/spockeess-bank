import { describe, expect, it } from "vitest";
import { jane, john, NOW, testContext } from "@/test/fixtures";
import type { Account } from "./account";
import {
  createAccount,
  deleteAccount,
  quoteTransfer,
  type TransferRequest,
  transferFunds,
  updateAccount,
} from "./bank";
import { MAX_CENTS } from "./money";

const accounts: readonly Account[] = [john, jane];

/** Fails the test when the operation was refused, and gives the accounts by id otherwise. */
function accepted<E>(result: { ok: true; value: Account[] } | { ok: false; error: E }) {
  if (!result.ok) throw new Error(`Refused: ${result.error}`);
  return (id: string) => {
    const account = result.value.find((candidate) => candidate.id === id);
    if (!account) throw new Error(`No account ${id}`);
    return account;
  };
}

describe("createAccount", () => {
  const details = {
    ownerId: "111222333",
    firstName: "Nyota",
    lastName: "Uhura",
    currency: "CHF",
    balance: 25000,
  } as const;

  it("adds the account with a new id, an empty history and the creation time", () => {
    const result = createAccount(accounts, details, testContext());

    expect(result).toEqual({
      ok: true,
      value: [john, jane, { ...details, id: "id-1", transactions: [], updatedAt: NOW }],
    });
  });

  it("measures a name without the spaces around it", () => {
    const result = createAccount(accounts, { ...details, firstName: ` ${"a".repeat(50)} ` }, testContext());

    expect(result.ok && result.value[2]?.firstName).toBe("a".repeat(50));
  });

  it("stores names without the spaces around them", () => {
    const result = createAccount(accounts, { ...details, firstName: " Nyota ", lastName: "Uhura  " }, testContext());

    expect(result.ok && result.value[2]).toEqual(expect.objectContaining({ firstName: "Nyota", lastName: "Uhura" }));
  });

  it("opens a second account for an owner in another currency, but not in the same one", () => {
    expect(createAccount(accounts, { ...details, ownerId: john.ownerId }, testContext()).ok).toBe(true);
    expect(createAccount(accounts, { ...details, ownerId: john.ownerId, currency: "USD" }, testContext())).toEqual({
      ok: false,
      error: "duplicate-account",
    });
  });

  it.each([
    ["an owner id that is not nine digits", { ownerId: "12345678" }],
    ["an owner id with a letter", { ownerId: "12345678a" }],
    ["a blank first name", { firstName: "  " }],
    ["a blank last name", { lastName: "" }],
    ["a first name over 50 characters", { firstName: "a".repeat(51) }],
    ["a last name over 50 characters", { lastName: "a".repeat(51) }],
    ["a negative balance", { balance: -1 }],
    ["a fractional balance", { balance: 10.5 }],
  ])("refuses %s", (_case, invalid) => {
    expect(createAccount(accounts, { ...details, ...invalid }, testContext())).toEqual({
      ok: false,
      error: "invalid-details",
    });
  });

  it("refuses a currency the bank does not handle", () => {
    const smuggled = { ...details, currency: "XXX" } as unknown as typeof details;

    expect(createAccount(accounts, smuggled, testContext())).toEqual({ ok: false, error: "invalid-details" });
  });

  it("does not modify the accounts it is given", () => {
    const before = structuredClone(accounts);
    createAccount(accounts, details, testContext());

    expect(accounts).toEqual(before);
  });
});

describe("updateAccount", () => {
  const unchanged = {
    ownerId: john.ownerId,
    firstName: john.firstName,
    lastName: john.lastName,
    balance: john.balance,
    expectedBalance: john.balance,
  };

  it("changes the details and the update time, and leaves the other accounts alone", () => {
    const result = updateAccount(accounts, john.id, { ...unchanged, firstName: "Johnny" }, testContext());
    const account = accepted(result);

    expect(account("1")).toEqual({ ...john, firstName: "Johnny", updatedAt: NOW });
    expect(account("2")).toBe(jane);
  });

  it("never changes the currency, even if one is slipped in", () => {
    const withCurrency = { ...unchanged, currency: "RUB" };
    const account = accepted(updateAccount(accounts, john.id, withCurrency, testContext()));

    expect(account("1").currency).toBe("USD");
  });

  it("records a higher balance as a credit adjustment", () => {
    const account = accepted(updateAccount(accounts, john.id, { ...unchanged, balance: 175050 }, testContext()));

    expect(account("1").balance).toBe(175050);
    expect(account("1").transactions).toEqual([
      {
        id: "id-1",
        type: "credit",
        amount: 25050,
        exchange: null,
        balanceAfter: 175050,
        counterparty: null,
        counterpartyId: null,
        label: "Balance adjustment",
        date: NOW,
      },
    ]);
  });

  it("records a lower balance as a debit adjustment", () => {
    const account = accepted(updateAccount(accounts, john.id, { ...unchanged, balance: 0 }, testContext()));

    expect(account("1").transactions).toEqual([
      expect.objectContaining({ type: "debit", amount: 150000, balanceAfter: 0, counterparty: null }),
    ]);
  });

  it("records nothing when the balance is the same", () => {
    const account = accepted(updateAccount(accounts, john.id, { ...unchanged, lastName: "Smith" }, testContext()));

    expect(account("1").transactions).toEqual([]);
  });

  it("keeps a transfer made meanwhile when the balance was left as it was", () => {
    const moved = accounts.map((account) => (account.id === "1" ? { ...account, balance: 140000 } : account));
    const account = accepted(updateAccount(moved, john.id, { ...unchanged, firstName: "Johnny" }, testContext()));

    expect(account("1")).toEqual(expect.objectContaining({ firstName: "Johnny", balance: 140000, transactions: [] }));
  });

  it("refuses a new balance typed over one that moved meanwhile", () => {
    const moved = accounts.map((account) => (account.id === "1" ? { ...account, balance: 140000 } : account));

    expect(updateAccount(moved, john.id, { ...unchanged, balance: 175050 }, testContext())).toEqual({
      ok: false,
      error: "balance-changed",
    });
  });

  it("stores names without the spaces around them", () => {
    const account = accepted(
      updateAccount(accounts, john.id, { ...unchanged, firstName: "  Johnny ", lastName: " Doe " }, testContext()),
    );

    expect(account("1")).toEqual(expect.objectContaining({ firstName: "Johnny", lastName: "Doe" }));
  });

  it("refuses an owner id that already holds an account in this currency, and accepts the others", () => {
    const johnsOtherDollars: Account = { ...john, id: "3", ownerId: "111222333" };
    expect(
      updateAccount([...accounts, johnsOtherDollars], john.id, { ...unchanged, ownerId: "111222333" }, testContext()),
    ).toEqual({ ok: false, error: "duplicate-account" });
    expect(updateAccount(accounts, john.id, { ...unchanged, ownerId: jane.ownerId }, testContext()).ok).toBe(true);
    expect(updateAccount(accounts, john.id, unchanged, testContext()).ok).toBe(true);
  });

  it("refuses malformed details, such as a negative balance", () => {
    expect(updateAccount(accounts, "1", { ...unchanged, balance: -1 }, testContext())).toEqual({
      ok: false,
      error: "invalid-details",
    });
    expect(updateAccount(accounts, "1", { ...unchanged, ownerId: "1" }, testContext())).toEqual({
      ok: false,
      error: "invalid-details",
    });
  });

  it("refuses an unknown account", () => {
    expect(updateAccount(accounts, "nope", unchanged, testContext())).toEqual({ ok: false, error: "unknown-account" });
  });
});

describe("deleteAccount", () => {
  it("removes an account that holds no money", () => {
    const empty = { ...john, balance: 0 };
    expect(deleteAccount([empty, jane], john.id)).toEqual({ ok: true, value: [jane] });
  });

  it("refuses an account that still holds money, which would vanish with it", () => {
    expect(deleteAccount(accounts, john.id)).toEqual({ ok: false, error: "balance-not-zero" });
  });

  it("changes nothing for an unknown id", () => {
    expect(deleteAccount(accounts, "nope")).toEqual({ ok: true, value: [john, jane] });
  });
});

describe("transferFunds", () => {
  // John holds 1,500.00 USD and Jane 2,000.00 EUR; 100.00 EUR is 119.05 USD.
  const request: TransferRequest = { fromId: "1", toId: "2", amount: 10000, currency: "EUR", label: "Rent" };

  it("refuses a description over 100 characters, and changes nothing", () => {
    expect(transferFunds(accounts, { ...request, label: "a".repeat(101) }, testContext())).toEqual({
      ok: false,
      error: "invalid-label",
    });
    expect(transferFunds(accounts, { ...request, label: "a".repeat(100) }, testContext()).ok).toBe(true);
  });

  it("debits the source and credits the destination, each in its own currency", () => {
    const account = accepted(transferFunds(accounts, request, testContext()));

    expect(account("1").balance).toBe(150000 - 11905);
    expect(account("2").balance).toBe(200000 + 10000);
  });

  it("records the debit in the source account currency, with the amount ordered and the rate", () => {
    const account = accepted(transferFunds(accounts, request, testContext()));

    expect(account("1").transactions).toEqual([
      {
        id: "id-1",
        type: "debit",
        amount: 11905,
        exchange: { amount: 10000, currency: "EUR", rate: 1 / 0.84 },
        balanceAfter: 138095,
        counterparty: "Jane Doe · 194752680 · EUR",
        counterpartyId: "2",
        label: "Rent",
        date: NOW,
      },
    ]);
  });

  it("records the credit on the destination account", () => {
    const account = accepted(transferFunds(accounts, request, testContext()));

    expect(account("2").transactions).toEqual([
      {
        id: "id-2",
        type: "credit",
        amount: 10000,
        exchange: null,
        balanceAfter: 210000,
        counterparty: "John Doe · 583920475 · USD",
        counterpartyId: "1",
        label: "Rent",
        date: NOW,
      },
    ]);
  });

  it("converts through a third currency on both sides", () => {
    // 630.00 DKK is 100.00 USD and 84.00 EUR.
    const account = accepted(transferFunds(accounts, { ...request, amount: 63000, currency: "DKK" }, testContext()));

    expect(account("1").balance).toBe(150000 - 10000);
    expect(account("2").balance).toBe(200000 + 8400);
  });

  it("stamps both accounts and no other", () => {
    const bystander: Account = { ...jane, id: "3", ownerId: "333333333" };
    const account = accepted(transferFunds([...accounts, bystander], request, testContext()));

    expect(account("1").updatedAt).toBe(NOW);
    expect(account("2").updatedAt).toBe(NOW);
    expect(account("3")).toBe(bystander);
  });

  it("appends to the existing history, oldest first", () => {
    const first = transferFunds(accounts, request, testContext());
    if (!first.ok) throw new Error(first.error);
    const account = accepted(transferFunds(first.value, { ...request, label: "Coffee" }, testContext()));

    expect(account("1").transactions.map((transaction) => transaction.label)).toEqual(["Rent", "Coffee"]);
  });

  it("accepts a transfer of the whole balance", () => {
    const account = accepted(transferFunds(accounts, { ...request, amount: 150000, currency: "USD" }, testContext()));

    expect(account("1").balance).toBe(0);
  });

  it("refuses one cent more than the balance", () => {
    expect(transferFunds(accounts, { ...request, amount: 150001, currency: "USD" }, testContext())).toEqual({
      ok: false,
      error: "insufficient-funds",
    });
  });

  it("judges the payer before the destination is chosen", () => {
    expect(quoteTransfer(accounts, { fromId: "1", toId: "", amount: 150001, currency: "USD" })).toEqual({
      ok: false,
      error: "insufficient-funds",
    });
    expect(quoteTransfer(accounts, { fromId: "1", toId: "", amount: 150000, currency: "USD" })).toEqual({
      ok: false,
      error: "unknown-account",
    });
  });

  it("refuses to credit a balance beyond the largest amount the bank holds", () => {
    const full = accounts.map((account) => (account.id === "2" ? { ...account, balance: MAX_CENTS } : account));

    expect(transferFunds(full, { ...request, amount: 100, currency: "USD" }, testContext())).toEqual({
      ok: false,
      error: "balance-too-large",
    });
  });

  it("refuses a zero, negative or fractional amount", () => {
    for (const amount of [0, -100, 10.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(transferFunds(accounts, { ...request, amount }, testContext()), String(amount)).toEqual({
        ok: false,
        error: "invalid-amount",
      });
    }
  });

  it("refuses an amount worth less than a cent to the payer: a whole cent would be many times its value", () => {
    // One Russian cent is 0.0135 US cent.
    const ruble: Account = { ...jane, id: "3", ownerId: "333333333", currency: "RUB" };

    expect(transferFunds([john, ruble], { ...request, toId: "3", amount: 1, currency: "RUB" }, testContext())).toEqual({
      ok: false,
      error: "amount-too-small",
    });
  });

  it("creates no money, however small the transfers going back and forth", () => {
    // 0.01 EUR is 1.19 US cents and 0.05 USD is 4.2 euro cents: rounded to the nearest, both would favour the payer.
    let current: readonly Account[] = [john, jane];
    const send = (change: Partial<TransferRequest>) => {
      const result = transferFunds(current, { ...request, ...change }, testContext());
      if (result.ok) current = result.value;
    };
    for (let round = 0; round < 100; round++) {
      for (let cent = 0; cent < 5; cent++) send({ amount: 1, currency: "EUR" });
      send({ fromId: "2", toId: "1", amount: 5, currency: "USD" });
    }

    const balance = (id: string) => current.find((account) => account.id === id)?.balance;
    expect(balance("1")).toBeLessThan(john.balance);
    expect(balance("2")).toBeLessThanOrEqual(jane.balance);
  });

  it("refuses an amount worth less than a cent for the destination: it would vanish", () => {
    const ruble: Account = { ...jane, id: "3", ownerId: "333333333", currency: "RUB" };

    expect(
      transferFunds([john, ruble], { ...request, fromId: "3", toId: "1", amount: 1, currency: "RUB" }, testContext()),
    ).toEqual({ ok: false, error: "amount-too-small" });
  });

  it("refuses a transfer from an account to itself", () => {
    expect(transferFunds(accounts, { ...request, toId: "1" }, testContext())).toEqual({
      ok: false,
      error: "same-account",
    });
  });

  it("refuses an unknown account on either side", () => {
    expect(transferFunds(accounts, { ...request, fromId: "nope" }, testContext())).toEqual({
      ok: false,
      error: "unknown-account",
    });
    expect(transferFunds(accounts, { ...request, toId: "nope" }, testContext())).toEqual({
      ok: false,
      error: "unknown-account",
    });
  });

  it("does not modify the accounts it is given", () => {
    const before = structuredClone(accounts);
    transferFunds(accounts, request, testContext());

    expect(accounts).toEqual(before);
  });
});
