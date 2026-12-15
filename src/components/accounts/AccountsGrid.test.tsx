import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SEED_ACCOUNTS } from "@/domain/seed";
import { deleteAccount } from "@/server/actions";
import { router } from "@/test/nextNavigation";
import { renderWithProviders } from "@/test/render";
import { AccountsGrid } from "./AccountsGrid";

vi.mock("@/server/actions", () => ({ deleteAccount: vi.fn(async () => ({ ok: true, value: null })) }));

// John emptied: only an account that holds no money can be deleted.
const THREE = SEED_ACCOUNTS.slice(0, 3).map((account) => (account.id === "1" ? { ...account, balance: 0 } : account));
const rowOf = (ownerId: string) => screen.getByRole("row", { name: new RegExp(ownerId) });

describe("AccountsGrid", () => {
  it("links to the account creation page", () => {
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/accounts/new");
  });

  it("offers to show or hide the data columns only", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(screen.getByRole("button", { name: "Columns" }));

    const choices = screen.getAllByRole("checkbox").map((box) => box.closest("label")?.textContent);
    expect(choices).toEqual(["Owner ID", "First name", "Last name", "Balance", "Currency"]);
  });

  it("filters on the data columns only", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(screen.getByRole("button", { name: "Filters" }));
    await user.click(screen.getByRole("combobox", { name: "Column" }));

    const choices = screen.getAllByRole("option").map((option) => option.textContent);
    expect(choices).toEqual(["Owner ID", "First name", "Last name", "Balance", "Currency"]);
  });

  it("deletes an account only once confirmed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(within(rowOf("583920475")).getByRole("button", { name: "Delete account" }));
    const dialog = screen.getByRole("dialog", { name: "Delete this account?" });
    // The currency names the account: its owner may hold another one.
    expect(dialog).toHaveTextContent("John Doe · 583920475 · USD");
    // The click on an action must not also count as a click on the row.
    expect(router.push).not.toHaveBeenCalled();
    expect(deleteAccount).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(deleteAccount).toHaveBeenCalledExactlyOnceWith("1");
    expect(await screen.findByText("Account deleted successfully")).toBeInTheDocument();
  });

  it("keeps the confirmation open until the bank has answered", async () => {
    let answer = () => {};
    vi.mocked(deleteAccount).mockImplementationOnce(
      () => new Promise((resolve) => (answer = () => resolve({ ok: true, value: null }))),
    );
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(within(rowOf("583920475")).getByRole("button", { name: "Delete account" }));
    const dialog = screen.getByRole("dialog", { name: "Delete this account?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(dialog).toBeVisible();

    act(answer);
    expect(await screen.findByText("Account deleted successfully")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("refuses, before any confirmation, to delete an account that holds money", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(within(rowOf("194752680")).getByRole("button", { name: "Delete account" }));

    expect(await screen.findByText("Transfer the money out of this account before deleting it")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says so when the bank cannot be reached", async () => {
    vi.mocked(deleteAccount).mockRejectedValueOnce(new Error("fetch failed"));
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(within(rowOf("583920475")).getByRole("button", { name: "Delete account" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText(/The bank could not be reached/)).toBeInTheDocument();
  });

  it("keeps the account when the deletion is cancelled", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(within(rowOf("583920475")).getByRole("button", { name: "Delete account" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it("links each row to the pages of its account, so they open in a new tab too", () => {
    renderWithProviders(<AccountsGrid accounts={THREE} />);
    const actions = within(rowOf("194752680"));

    expect(actions.getByRole("link", { name: "Account details" })).toHaveAttribute("href", "/accounts/2");
    expect(actions.getByRole("link", { name: "Edit account" })).toHaveAttribute("href", "/accounts/2/edit");
    expect(actions.getByRole("link", { name: "Transfer to account" })).toHaveAttribute("href", "/transfer?to=2");
  });

  it("opens the details of an account when its row is clicked", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    await user.click(within(rowOf("194752680")).getByRole("gridcell", { name: "Jane" }));

    expect(router.push).toHaveBeenCalledExactlyOnceWith("/accounts/2");
  });

  it("shows the balance with two decimals and thousands separators", () => {
    renderWithProviders(<AccountsGrid accounts={THREE} />);

    expect(within(rowOf("194752680")).getByRole("gridcell", { name: "2,000.00" })).toBeInTheDocument();
  });

  it("lists the most recently changed account first", () => {
    const [first, second, third] = THREE;
    if (!first || !second || !third) throw new Error("The demo data has fewer than three accounts");
    renderWithProviders(
      <AccountsGrid
        accounts={[
          { ...first, updatedAt: "2026-03-01T00:00:00.000Z" },
          { ...second, updatedAt: null },
          { ...third, updatedAt: "2026-03-02T00:00:00.000Z" },
        ]}
      />,
    );

    const ownerIds = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("gridcell")[0]?.textContent);

    expect(ownerIds).toEqual([third.ownerId, first.ownerId, second.ownerId]);
  });
});
