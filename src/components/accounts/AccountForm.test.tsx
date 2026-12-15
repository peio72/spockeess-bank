import { screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { Activity } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Account } from "@/domain/account";
import { installBankApi } from "@/test/bankApi";
import { router } from "@/test/nextNavigation";
import { renderWithProviders } from "@/test/render";
import { AccountForm } from "./AccountForm";

let bank: ReturnType<typeof installBankApi>;
beforeEach(() => {
  bank = installBankApi();
});

const accounts = () => bank.accounts();
const account = (id: string) => bank.account(id);
const showForm = (edited?: Account) =>
  renderWithProviders(<AccountForm account={edited} ownerIds={accounts().map((account) => account.ownerId)} />);
const field = (name: string) => screen.getByRole("textbox", { name });

async function chooseCurrency(user: UserEvent, currency: string) {
  await user.click(screen.getByRole("combobox", { name: "Currency" }));
  await user.click(within(screen.getByRole("listbox")).getByRole("option", { name: currency }));
}

async function fillIn(user: UserEvent, ownerId = "111222333") {
  await user.type(field("Owner ID"), ownerId);
  await user.type(field("First name"), "Nyota");
  await user.type(field("Last name"), "Uhura");
  await user.type(field("Balance"), "150000");
  await chooseCurrency(user, "EUR");
}

describe("AccountForm, creating", () => {
  it("starts empty, with a zero balance and no currency", () => {
    showForm();

    expect(field("Owner ID")).toHaveValue("");
    expect(field("Balance")).toHaveValue("0.00");
    expect(screen.getByRole("combobox", { name: "Currency" })).toHaveTextContent(/^\W*$/);
  });

  it("starts afresh when Next shows the page again: a form left is abandoned, its errors with it", async () => {
    const user = userEvent.setup();
    // Next keeps a page it leaves inside a hidden <Activity>, and shows it again on return.
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <AccountForm ownerIds={accounts().map((account) => account.ownerId)} />
      </Activity>
    );
    const { rerender } = renderWithProviders(page("visible"));
    await user.type(field("First name"), "Nyota");
    await user.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByText("Owner ID is required")).toBeInTheDocument();

    rerender(page("hidden"));
    rerender(page("visible"));

    expect(field("First name")).toHaveValue("");
    expect(screen.queryByText("Owner ID is required")).not.toBeInTheDocument();
  });

  it("creates the account, confirms it and goes back to the list", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Account created successfully")).toBeInTheDocument();
    expect(accounts()).toHaveLength(101);
    expect(accounts().at(-1)).toMatchObject({
      ownerId: "111222333",
      firstName: "Nyota",
      lastName: "Uhura",
      currency: "EUR",
      balance: 150000,
      transactions: [],
    });
    expect(router.push).toHaveBeenCalledWith("/accounts");
  });

  it("submits on Enter", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user);
    await user.type(field("Last name"), "{Enter}");

    expect(await screen.findByText("Account created successfully")).toBeInTheDocument();
  });

  it("reports every missing field, focuses the first one and creates nothing", async () => {
    const user = userEvent.setup();
    showForm();

    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Owner ID is required")).toBeInTheDocument();
    expect(screen.getByText("First name is required")).toBeInTheDocument();
    expect(screen.getByText("Last name is required")).toBeInTheDocument();
    expect(screen.getByText("Currency is required")).toBeInTheDocument();
    expect(field("Owner ID")).toHaveFocus();
    expect(field("Owner ID")).toBeInvalid();
    expect(accounts()).toHaveLength(100);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("clears an error as soon as its field is corrected", async () => {
    const user = userEvent.setup();
    showForm();

    await user.click(screen.getByRole("button", { name: "Create" }));
    await screen.findByText("First name is required");
    await user.type(field("First name"), "N");

    expect(screen.queryByText("First name is required")).not.toBeInTheDocument();
    expect(screen.getByText("Last name is required")).toBeInTheDocument();
  });

  it("only lets digits into the owner id, nine at most", async () => {
    const user = userEvent.setup();
    showForm();

    await user.type(field("Owner ID"), "12ab-34 5678901");

    expect(field("Owner ID")).toHaveValue("123456789");
  });

  it("refuses an owner id that is not nine digits long", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user, "1234");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Owner ID must be a nine-digit number")).toBeInTheDocument();
    expect(accounts()).toHaveLength(100);
  });

  it("keeps the leading zeros of an owner id", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user, "000000042");
    await user.click(screen.getByRole("button", { name: "Create" }));

    await screen.findByText("Account created successfully");
    expect(accounts().at(-1)?.ownerId).toBe("000000042");
  });

  it("opens a second account for an owner in another currency", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user, "583920475");
    await user.click(screen.getByRole("button", { name: "Create" }));

    await screen.findByText("Account created successfully");
    expect(
      accounts()
        .filter((account) => account.ownerId === "583920475")
        .map((account) => account.currency),
    ).toEqual(["USD", "EUR"]);
  });

  it("refuses a second account of an owner in the same currency", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user, "194752680");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("This owner already has a EUR account")).toBeInTheDocument();
    expect(field("Owner ID")).toHaveFocus();
    expect(accounts()).toHaveLength(100);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("refuses a name made of spaces, and trims the others", async () => {
    const user = userEvent.setup();
    showForm();

    await fillIn(user);
    await user.clear(field("First name"));
    await user.type(field("First name"), "   ");
    await user.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByText("First name is required")).toBeInTheDocument();

    await user.type(field("First name"), "Nyota  ");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await screen.findByText("Account created successfully");
    expect(accounts().at(-1)?.firstName).toBe("Nyota");
  });

  it("generates a nine-digit owner id that is not taken", async () => {
    const user = userEvent.setup();
    showForm();

    await user.click(screen.getByRole("button", { name: "Generate" }));

    const input = field("Owner ID");
    if (!(input instanceof HTMLInputElement)) throw new Error("The owner ID is not an input");
    const generated = input.value;
    expect(generated).toMatch(/^\d{9}$/);
    expect(accounts().some((candidate) => candidate.ownerId === generated)).toBe(false);
  });
});

describe("AccountForm, editing", () => {
  it("is filled with the account", () => {
    showForm(account("1"));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Edit account 583920475 · USD");
    expect(field("Owner ID")).toHaveValue("583920475");
    expect(field("First name")).toHaveValue("John");
    expect(field("Last name")).toHaveValue("Doe");
    expect(field("Balance")).toHaveValue("1,500.00");
    expect(screen.getByRole("combobox", { name: "Currency" })).toHaveTextContent("USD");
  });

  it("shows the account as it is when Next shows the page again, not the changes left behind", async () => {
    const user = userEvent.setup();
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <AccountForm account={account("1")} ownerIds={accounts().map((account) => account.ownerId)} />
      </Activity>
    );
    const { rerender } = renderWithProviders(page("visible"));
    await user.clear(field("First name"));
    await user.type(field("First name"), "Johnny");

    rerender(page("hidden"));
    rerender(page("visible"));

    expect(field("First name")).toHaveValue("John");
  });

  it("does not let the currency be changed, and says why", () => {
    showForm(account("1"));

    expect(screen.getByRole("combobox", { name: "Currency" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("The currency of an account cannot be changed.")).toBeInTheDocument();
  });

  it("saves the changes, confirms them and goes back to the list", async () => {
    const user = userEvent.setup();
    showForm(account("1"));

    await user.clear(field("First name"));
    await user.type(field("First name"), "Johnny");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Account updated successfully")).toBeInTheDocument();
    expect(account("1")).toMatchObject({ firstName: "Johnny", lastName: "Doe", balance: 150000, transactions: [] });
    expect(router.push).toHaveBeenCalledWith("/accounts");
  });

  it("records a change of balance in the history", async () => {
    const user = userEvent.setup();
    showForm(account("1"));

    await user.type(field("Balance"), "{Backspace}");
    await user.click(screen.getByRole("button", { name: "Update" }));

    await screen.findByText("Account updated successfully");
    expect(account("1").balance).toBe(15000);
    expect(account("1").transactions).toEqual([
      expect.objectContaining({ type: "debit", amount: 135000, balanceAfter: 15000, label: "Balance adjustment" }),
    ]);
  });

  it("keeps a transfer made while the form was open, unless a new balance is typed over it", async () => {
    const user = userEvent.setup();
    showForm(account("1"));
    const transfer = { fromId: "1", toId: "2", amount: 10000, currency: "USD", label: "" };
    bank.send({ method: "POST", path: "/transfers", body: transfer });

    await user.type(field("Balance"), "{Backspace}");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText(/Money moved since this page was opened/)).toBeInTheDocument();
    expect(account("1").balance).toBe(140000);
  });

  it("keeps to the balance it opened with when the page is read again meanwhile", async () => {
    const user = userEvent.setup();
    const { rerender } = showForm(account("1"));
    const transfer = { fromId: "1", toId: "2", amount: 10000, currency: "USD", label: "" };
    bank.send({ method: "POST", path: "/transfers", body: transfer });
    rerender(<AccountForm account={account("1")} ownerIds={accounts().map((account) => account.ownerId)} />);

    await user.type(field("First name"), "ny");
    await user.click(screen.getByRole("button", { name: "Update" }));

    await screen.findByText("Account updated successfully");
    expect(account("1")).toMatchObject({ firstName: "Johnny", balance: 140000, transactions: [expect.anything()] });
  });

  it("goes back without saving when nothing changed", async () => {
    const user = userEvent.setup();
    const before = accounts();
    showForm(account("1"));

    await user.click(screen.getByRole("button", { name: "Update" }));

    await expect.poll(() => router.push).toHaveBeenCalledWith("/accounts");
    expect(accounts()).toEqual(before);
    expect(screen.queryByText("Account updated successfully")).not.toBeInTheDocument();
  });

  it("refuses the owner id of another account in the same currency", async () => {
    const user = userEvent.setup();
    showForm(account("1"));

    await user.clear(field("Owner ID"));
    await user.type(field("Owner ID"), "836899506");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("This owner already has a USD account")).toBeInTheDocument();
    expect(account("1").ownerId).toBe("583920475");
  });

  it("recovers when the account was deleted in the meantime", async () => {
    const user = userEvent.setup();
    showForm(account("1"));
    bank.empty("1");
    bank.send({ method: "DELETE", path: "/accounts/1", body: undefined });

    await user.type(field("First name"), "ny");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("This account no longer exists")).toBeInTheDocument();
    expect(router.push).toHaveBeenCalledWith("/accounts");
  });

  it.each([
    ["an edit", "to the account", "1", "/accounts/1"],
    ["a creation", "to the list", undefined, "/accounts"],
  ])("cancels %s back %s", (_what, _where, id, href) => {
    showForm(id ? account(id) : undefined);

    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", href);
  });
});

describe("AccountForm, when the bank cannot be reached", () => {
  it("says so, keeps what was typed and stays on the form", async () => {
    const user = userEvent.setup();
    showForm();
    await fillIn(user);
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });

    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText(/The bank could not be reached/)).toBeInTheDocument();
    expect(field("First name")).toHaveValue("Nyota");
    expect(router.push).not.toHaveBeenCalled();
  });
});
