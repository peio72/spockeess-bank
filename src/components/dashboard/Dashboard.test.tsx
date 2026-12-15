import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Account } from "@/domain/account";
import { transferFunds } from "@/domain/bank";
import { REPORTING_CURRENCY, summarize } from "@/domain/summary";
import { jane, john, testContext } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";
import { Dashboard } from "./Dashboard";

/** The value shown under a figure's label. */
const figure = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling;

/** The dashboard of these accounts, summed up as the page does it on the server. */
const show = (accounts: readonly Account[] = [john, jane]) =>
  renderWithProviders(<Dashboard summary={summarize(accounts, REPORTING_CURRENCY)} />);

describe("Dashboard", () => {
  it("gives the figures of the bank, totals in dollars", () => {
    show();

    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    // 1,500.00 USD and 2,000.00 EUR at 0.84 EUR per dollar.
    expect(figure("Total assets")).toHaveTextContent("3,880.95 USD");
    expect(figure("Accounts")).toHaveTextContent("2");
    expect(figure("Transfers made")).toHaveTextContent("0");
    expect(figure("Amount transferred")).toHaveTextContent("0.00 USD");
  });

  it("shows where the money is, largest share first", () => {
    show();

    const [eur, usd] = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(eur).toHaveTextContent("EUR 1 account2,000.00 EUR 61%");
    expect(usd).toHaveTextContent("USD 1 account1,500.00 USD 39%");
  });

  it("lists the latest transfers, each leading to both accounts", () => {
    const transfer = { fromId: "2", toId: "1", amount: 10000, currency: "EUR", label: "Rent" } as const;
    const result = transferFunds([john, jane], transfer, testContext());
    if (!result.ok) throw new Error(result.error);
    show(result.value);

    const row = within(screen.getByRole("table", { name: "Recent transfers" })).getByRole("row", { name: /Jane Doe/ });
    expect(row).toHaveTextContent("Jane Doe · 194752680 · EURJohn Doe · 583920475 · USD100.00 EUR");
    expect(within(row).getByRole("link", { name: "Jane Doe · 194752680 · EUR" })).toHaveAttribute(
      "href",
      "/accounts/2",
    );
    expect(within(row).getByRole("link", { name: "John Doe · 583920475 · USD" })).toHaveAttribute(
      "href",
      "/accounts/1",
    );
    expect(figure("Transfers made")).toHaveTextContent("1");
    // 100.00 EUR at 0.84 EUR per dollar.
    expect(figure("Amount transferred")).toHaveTextContent("119.05 USD");
  });

  it("says so when there is nothing to show", () => {
    show([]);

    expect(screen.getByText("No accounts yet.")).toBeVisible();
    expect(screen.getByText("No transfers yet.")).toBeVisible();
  });

  it("offers the two actions that start from here", () => {
    show();

    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/accounts/new");
    expect(screen.getByRole("link", { name: "Transfer funds" })).toHaveAttribute("href", "/transfer");
  });
});
