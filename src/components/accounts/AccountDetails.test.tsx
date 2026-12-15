import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { transferFunds } from "@/domain/bank";
import { installBankApi } from "@/test/bankApi";
import { jane, john, testContext } from "@/test/fixtures";
import { router } from "@/test/nextNavigation";
import { renderWithProviders } from "@/test/render";
import { AccountDetails } from "./AccountDetails";
import { AccountNotFound } from "./AccountNotFound";

describe("AccountDetails", () => {
  it("shows the account as text rather than form fields", () => {
    renderWithProviders(<AccountDetails account={jane} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Account 194752680 · EUR");
    expect(screen.getByText("Owner ID").nextElementSibling).toHaveTextContent("194752680");
    expect(screen.getByText("First name").nextElementSibling).toHaveTextContent("Jane");
    expect(screen.getByText("Last name").nextElementSibling).toHaveTextContent("Doe");
    expect(screen.getByText("Balance").nextElementSibling).toHaveTextContent("2,000.00 EUR");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("shows the history of the account", () => {
    const transfer = { fromId: "1", toId: "2", amount: 10000, currency: "EUR", label: "Rent" } as const;
    const result = transferFunds([john, jane], transfer, testContext());
    if (!result.ok) throw new Error(result.error);
    const [, credited] = result.value;
    if (!credited) throw new Error("No credited account");
    renderWithProviders(<AccountDetails account={credited} />);

    const row = within(screen.getByRole("table", { name: "Transaction history" })).getByRole("row", { name: /Rent/ });
    expect(row).toHaveTextContent("+100.00 EUR");
    expect(row).toHaveTextContent("John Doe · 583920475 · USD");
  });

  it("links to the edit form and a transfer to this account", () => {
    renderWithProviders(<AccountDetails account={jane} />);

    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/accounts/2/edit");
    expect(screen.getByRole("link", { name: "Transfer to this account" })).toHaveAttribute("href", "/transfer?to=2");
  });

  it("deletes the account once confirmed, then goes back to the list", async () => {
    const bank = installBankApi();
    bank.empty("2");
    const user = userEvent.setup();
    renderWithProviders(<AccountDetails account={bank.account("2")} />);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Delete this account?" })).getByRole("button", { name: "Delete" }),
    );

    expect(await screen.findByText("Account deleted successfully")).toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledExactlyOnceWith("/accounts");
    expect(bank.accounts().some((account) => account.id === "2")).toBe(false);
  });
});

describe("AccountNotFound", () => {
  it("says the account does not exist, and leads back to the list", () => {
    render(<AccountNotFound />);

    expect(screen.getByRole("alert")).toHaveTextContent("This account does not exist");
    expect(screen.getByRole("link", { name: "Back to the accounts" })).toHaveAttribute("href", "/accounts");
  });
});
