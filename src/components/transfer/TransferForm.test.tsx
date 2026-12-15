import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installBankApi } from "@/test/bankApi";
import { JANE_LABEL, JOHN_LABEL } from "@/test/fixtures";
import { router } from "@/test/nextNavigation";
import { renderWithProviders } from "@/test/render";
import { TRANSFER_ANIMATION_MS, TransferForm } from "./TransferForm";

// A third-party SVG player with nothing of ours to test; the e2e tests run the real one.
vi.mock("./RocketAnimation", () => ({ default: () => null }));

let bank: ReturnType<typeof installBankApi>;
beforeEach(() => {
  bank = installBankApi();
});

const account = (id: string) => bank.account(id);
/** The form as the page renders it: with the accounts of the bank, and the destination of the URL if any. */
const show = (toId?: string) => renderWithProviders(<TransferForm accounts={bank.accounts()} toId={toId} />);
const amount = () => screen.getByRole("textbox", { name: "Amount" });
const from = () => screen.getByRole("combobox", { name: "From account" });
const to = () => screen.getByRole("combobox", { name: "To account" });
const currency = () => screen.getByRole("combobox", { name: "Currency" });

async function choose(user: UserEvent, combobox: HTMLElement, search: string, option: string) {
  await user.click(combobox);
  await user.type(combobox, search);
  await user.click(await screen.findByRole("option", { name: option }));
}

/** Opens the form on a transfer of 100.00 EUR from John (USD) to Jane (EUR). */
async function prepareTransfer(user: UserEvent) {
  show("2");
  await choose(user, from(), "John Doe", JOHN_LABEL);
  await user.type(amount(), "10000");
}

afterEach(() => {
  vi.useRealTimers();
});

describe("TransferForm", () => {
  it("starts with a zero amount in USD and no account", () => {
    show();

    expect(amount()).toHaveValue("0.00");
    expect(currency()).toHaveTextContent("USD");
    expect(from()).toHaveValue("");
    expect(to()).toHaveValue("");
  });

  it("expresses the amount in the currency of the first account chosen", async () => {
    const user = userEvent.setup();
    show();

    await choose(user, from(), "Jane Doe", JANE_LABEL);
    expect(currency()).toHaveTextContent("EUR");

    await choose(user, to(), "John Doe", JOHN_LABEL);
    expect(currency()).toHaveTextContent("EUR");
  });

  it("fills in the destination and its currency from the URL", () => {
    show("2");

    expect(to()).toHaveValue(JANE_LABEL);
    expect(currency()).toHaveTextContent("EUR");
    expect(screen.getByText("Balance: 2,000.00 EUR")).toBeInTheDocument();
  });

  it.each([
    ["2", "/accounts/2"],
    [undefined, "/accounts"],
  ])("cancels back to the account it was opened from, or to the list (destination %j)", (toId, href) => {
    show(toId);

    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", href);
  });

  it("ignores an unknown account in the URL", () => {
    show("unknown");

    expect(to()).toHaveValue("");
    expect(currency()).toHaveTextContent("USD");
  });

  it("does not offer the account already chosen on the other side", async () => {
    const user = userEvent.setup();
    show("2");

    await user.click(from());
    await user.type(from(), "Doe");

    expect(await screen.findByRole("option", { name: JOHN_LABEL })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: JANE_LABEL })).not.toBeInTheDocument();
  });

  it("previews both balances, converted to the currency of each account", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);

    expect(amount()).toHaveValue("100.00");
    // 100.00 EUR is 119.05 USD.
    expect(screen.getByRole("combobox", { name: "From account" })).toHaveAccessibleDescription(
      "Balance: 1,500.00 USD → 1,380.95 USD after transfer",
    );
    expect(screen.getByRole("combobox", { name: "To account" })).toHaveAccessibleDescription(
      "Balance: 2,000.00 EUR → 2,100.00 EUR after transfer",
    );
  });

  it("requires an amount and both accounts", async () => {
    const user = userEvent.setup();
    show();

    await user.click(screen.getByRole("button", { name: "Transfer" }));

    expect(await screen.findByText("Amount must be greater than zero")).toBeInTheDocument();
    expect(screen.getByText("From account is required")).toBeInTheDocument();
    expect(screen.getByText("To account is required")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirm transfer" })).not.toBeInTheDocument();
  });

  it("warns while typing that the source account cannot cover the amount, and blocks the transfer", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);

    await user.type(amount(), "000");
    expect(screen.getByText("Insufficient funds in the source account")).toBeInTheDocument();
    expect(amount()).toBeInvalid();

    await user.click(screen.getByRole("button", { name: "Transfer" }));
    expect(screen.queryByRole("button", { name: "Confirm transfer" })).not.toBeInTheDocument();
    expect(account("1")?.balance).toBe(150000);
  });

  it("warns of an overdraft before the destination is chosen", async () => {
    const user = userEvent.setup();
    show();
    await choose(user, from(), "John Doe", JOHN_LABEL);

    await user.type(amount(), "10000000");

    expect(screen.getByText("Insufficient funds in the source account")).toBeInTheDocument();
    expect(amount()).toBeInvalid();
  });

  it("drops the warning when the source account is cleared", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);
    await user.type(amount(), "000");

    await user.clear(from());

    expect(screen.queryByText("Insufficient funds in the source account")).not.toBeInTheDocument();
  });

  it("asks for a confirmation with the form locked, and lets the user go back to modify it", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);

    await user.click(screen.getByRole("button", { name: "Transfer" }));

    expect(await screen.findByRole("button", { name: "Confirm transfer" })).toBeInTheDocument();
    // What each side moves, in its own currency: 100.00 EUR is 119.05 USD.
    expect(screen.getByRole("alert")).toHaveTextContent(
      "John Doe pays 119.05 USD. Jane Doe receives 100.00 EUR. Nothing has moved yet: check, then confirm.",
    );
    expect(amount()).toHaveAttribute("readonly");
    expect(from()).toHaveAttribute("readonly");
    // An empty description keeps its label above the field, so a click on it moves nothing.
    expect(screen.getByText("Description", { selector: "label" })).toHaveAttribute("data-shrink", "true");
    // Focused, it shows no blinking caret, which would read as editable.
    expect(getComputedStyle(screen.getByRole("textbox", { name: "Description" })).caretColor).toBe("rgba(0, 0, 0, 0)");
    // Nothing invites an edit: the lists show no arrow to open them.
    for (const arrow of screen.queryAllByRole("button", { name: "Open", hidden: true }))
      expect(arrow).not.toBeVisible();
    expect(account("1")?.balance).toBe(150000);

    await user.click(screen.getByRole("button", { name: "Modify" }));

    expect(amount()).not.toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Transfer" })).toBeInTheDocument();
  });

  it("stops at the review on a double-click, with the focus on the summary", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);

    await user.dblClick(screen.getByRole("button", { name: "Transfer" }));
    // In a browser the second click can land on the new button under the pointer: it counts as click 2.
    fireEvent.click(screen.getByRole("button", { name: "Confirm transfer" }), { detail: 2 });

    expect(screen.getByRole("alert")).toHaveFocus();
    expect(screen.queryByText("Transferring funds…")).not.toBeInTheDocument();
    expect(account("1")?.balance).toBe(150000);
  });

  it("confirms from the keyboard, and gives the focus back to Transfer after Modify", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);

    await user.click(screen.getByRole("button", { name: "Transfer" }));
    await user.click(screen.getByRole("button", { name: "Modify" }));
    expect(screen.getByRole("button", { name: "Transfer" })).toHaveFocus();

    await user.keyboard("{Enter}");
    // From the summary, past "Modify", to "Confirm transfer".
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Confirm transfer" })).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(await screen.findByText("Transferring funds…")).toBeInTheDocument();
  });

  it("keeps the amount under review when something is pasted into it", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);
    await user.click(screen.getByRole("button", { name: "Transfer" }));

    await user.click(amount());
    await user.paste("5");

    expect(amount()).toHaveValue("100.00");
  });

  it("moves the money at once, plays one whole flight, then confirms and returns to the list", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await prepareTransfer(user);
    await user.type(screen.getByRole("textbox", { name: "Description" }), "Rent");
    await user.click(screen.getByRole("button", { name: "Transfer" }));
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));

    expect(screen.getByRole("status")).toHaveTextContent("Transferring funds");
    await waitFor(() => expect(account("1")?.balance).toBe(138095));
    // The bank has answered, but the rocket finishes its flight first.
    expect(router.push).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(TRANSFER_ANIMATION_MS));

    expect(await screen.findByText("Funds transferred successfully")).toBeInTheDocument();
    expect(account("2")?.balance).toBe(210000);
    expect(account("1")?.transactions).toEqual([
      expect.objectContaining({
        type: "debit",
        amount: 11905,
        exchange: expect.objectContaining({ amount: 10000, currency: "EUR" }),
        counterparty: JANE_LABEL,
        label: "Rent",
      }),
    ]);
    expect(account("2")?.transactions).toEqual([
      expect.objectContaining({
        type: "credit",
        amount: 10000,
        exchange: null,
        counterparty: JOHN_LABEL,
        label: "Rent",
      }),
    ]);
    expect(router.push).toHaveBeenCalledWith("/accounts");
  });

  it("keeps the transfer, and leads nowhere, if the page is left during the animation", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = show("2");
    await choose(user, from(), "John Doe", JOHN_LABEL);
    await user.type(amount(), "10000");
    await user.click(screen.getByRole("button", { name: "Transfer" }));
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));

    unmount();
    await act(() => vi.advanceTimersByTimeAsync(TRANSFER_ANIMATION_MS));

    expect(account("1")?.balance).toBe(138095);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("reports a transfer refused at the last moment and reopens the form", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await prepareTransfer(user);
    await user.click(screen.getByRole("button", { name: "Transfer" }));

    // The source account is emptied by someone else while the transfer is under review.
    bank.empty("1");
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));
    await act(() => vi.advanceTimersByTimeAsync(TRANSFER_ANIMATION_MS));

    expect(await screen.findByRole("alert")).toHaveTextContent("Insufficient funds in the source account");
    expect(screen.getByRole("button", { name: "Transfer" })).toBeInTheDocument();
    expect(account("2")?.balance).toBe(200000);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("says so when the bank cannot be reached, and reopens the form", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await prepareTransfer(user);
    await user.click(screen.getByRole("button", { name: "Transfer" }));
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));
    await act(() => vi.advanceTimersByTimeAsync(TRANSFER_ANIMATION_MS));

    expect(await screen.findByRole("alert")).toHaveTextContent("The bank did not confirm the transfer");
    expect(screen.getByRole("button", { name: "Transfer" })).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("starts afresh when Next shows the page again, after a transfer or without one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    // Next keeps a page it leaves inside a hidden <Activity>, and shows it again on return.
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <TransferForm accounts={bank.accounts()} toId="2" />
      </Activity>
    );
    const { rerender } = renderWithProviders(page("visible"));
    await choose(user, from(), "John Doe", JOHN_LABEL);
    await user.type(amount(), "10000");

    await user.click(screen.getByRole("button", { name: "Transfer" }));
    expect(await screen.findByRole("button", { name: "Confirm transfer" })).toBeInTheDocument();

    rerender(page("hidden"));
    rerender(page("visible"));
    // The review left behind does not come back: its balances may be stale.
    expect(screen.queryByRole("button", { name: "Confirm transfer" })).not.toBeInTheDocument();
    expect(amount()).toHaveValue("0.00");

    await choose(user, from(), "John Doe", JOHN_LABEL);
    await user.type(amount(), "10000");
    await user.click(screen.getByRole("button", { name: "Transfer" }));
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));
    await act(() => vi.advanceTimersByTimeAsync(TRANSFER_ANIMATION_MS));
    expect(await screen.findByText("Funds transferred successfully")).toBeInTheDocument();

    rerender(page("hidden"));
    rerender(page("visible"));
    expect(screen.queryByText(/Transferring funds/)).not.toBeInTheDocument();
    expect(amount()).toHaveValue("0.00");
    expect(screen.getByRole("button", { name: "Transfer" })).toBeEnabled();
  });

  it("refuses an amount too small to be worth a cent on both sides", async () => {
    const user = userEvent.setup();
    await prepareTransfer(user);
    // One Russian cent is a fraction of a cent in dollars and in euros.
    await user.clear(amount());
    await user.type(amount(), "1");
    await user.click(currency());
    await user.click(await screen.findByRole("option", { name: "RUB" }));

    await user.click(screen.getByRole("button", { name: "Transfer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("worth less than a cent");
    expect(screen.queryByRole("button", { name: "Confirm transfer" })).not.toBeInTheDocument();
  });

  it("puts the form out of reach while the transfer is processed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await prepareTransfer(user);
    await user.click(screen.getByRole("button", { name: "Transfer" }));
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));

    // A modal: the rest of the page is hidden from assistive technologies, and inert under it.
    expect(screen.getByRole("status")).toHaveTextContent("Transferring funds");
    expect(screen.queryByRole("textbox", { name: "Amount" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Amount", hidden: true }).closest("form")).toHaveAttribute("inert");
  });

  it("says how the transfer ended on the page the user went to, when they left before the answer", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <TransferForm accounts={bank.accounts()} toId="2" />
      </Activity>
    );
    const { rerender } = renderWithProviders(page("visible"));
    await choose(user, from(), "John Doe", JOHN_LABEL);
    await user.type(amount(), "10000");
    await user.click(screen.getByRole("button", { name: "Transfer" }));
    // The money leaves John's account between the review and the confirmation.
    bank.empty("1");
    await user.click(await screen.findByRole("button", { name: "Confirm transfer" }));

    // The browser's back button leaves the page: Next hides it.
    rerender(page("hidden"));
    await act(() => vi.advanceTimersByTimeAsync(TRANSFER_ANIMATION_MS));

    expect(await screen.findByText(/The transfer was not made\. Insufficient funds/)).toBeInTheDocument();
  });
});
