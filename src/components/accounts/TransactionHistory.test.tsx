import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Account } from "@/domain/account";
import { jane, john } from "@/test/fixtures";
import { TransactionHistory } from "./TransactionHistory";

const active: Account = {
  ...john,
  balance: 143145,
  transactions: [
    {
      id: "t1",
      type: "debit",
      amount: 11905,
      exchange: { amount: 10000, currency: "EUR", rate: 1 / 0.84 },
      balanceAfter: 138095,
      counterparty: "Jane Doe · 194752680 · EUR",
      counterpartyId: "2",
      label: "Rent",
      date: "2026-03-15T10:30:00.000Z",
    },
    {
      id: "t2",
      type: "credit",
      amount: 5050,
      exchange: null,
      balanceAfter: 143145,
      counterparty: null,
      counterpartyId: null,
      label: "Balance adjustment",
      date: "2026-03-16T08:00:00.000Z",
    },
  ],
};

const bodyRows = () => screen.getAllByRole("row").slice(1);
/** Text of each cell of a body row, the most recent transaction being row 0. */
function cells(index: number) {
  const row = bodyRows()[index];
  if (!row) throw new Error(`No row ${index}`);
  return within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
}

describe("TransactionHistory", () => {
  it("says so when the account has no transaction", () => {
    render(<TransactionHistory account={jane} />);

    expect(screen.getByText("No transactions yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("lists the transactions, most recent first", () => {
    render(<TransactionHistory account={active} />);

    expect(bodyRows()).toHaveLength(2);
    expect(bodyRows()[0]).toHaveTextContent("Balance adjustment");
    expect(bodyRows()[1]).toHaveTextContent("Rent");
  });

  it("shows a debit in the account currency, with the amount ordered in another currency and its rate", () => {
    render(<TransactionHistory account={active} />);

    // The other side of the transfer, read with the type: a debit goes to it, a credit comes from it.
    expect(screen.getByRole("columnheader", { name: "From / to" })).toBeInTheDocument();
    expect(cells(1)).toEqual([
      "Mar 15, 2026, 10:30 UTC",
      "Debit",
      "-119.05 USD",
      "100.00 EUR (1 EUR = 1.19048 USD)",
      "1,380.95 USD",
      "Jane Doe · 194752680 · EUR",
      "Rent",
    ]);
  });

  it("shows a credit with a plus sign, and a dash when there is no other account", () => {
    render(<TransactionHistory account={active} />);

    expect(cells(0).slice(1)).toEqual(["Credit", "+50.50 USD", "—", "1,431.45 USD", "—", "Balance adjustment"]);
  });
});
