import { z } from "zod";
import {
  type Account,
  type AccountSummary,
  accountLabel,
  currencySchema,
  hasAccountIn,
  NAME_MAX_LENGTH,
  OWNER_ID_PATTERN,
  type Transaction,
} from "./account";
import { CURRENCIES, type Currency, convert, exchangeRate } from "./currency";
import { type Cents, MAX_CENTS } from "./money";
import { err, ok, type Result } from "./result";

/**
 * The business rules of the bank, as pure functions: they take the current
 * accounts and return the next ones, or the reason why the operation is
 * refused. They never mutate their input and know nothing about React or the
 * store, which makes them trivial to test and impossible to bypass from the UI.
 */

/** What the outside world provides: the current time and fresh identifiers. */
export interface Context {
  now: string;
  newId: () => string;
}

// The shape of a request only: whether it is acceptable is the rules' call, which answers with a reason.
const accountDetailsSchema = z.object({
  ownerId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  balance: z.number(),
});

const newAccountSchema = accountDetailsSchema.extend({ currency: currencySchema });

/** The currency is not part of it: it never changes once an account is open. */
const accountChangesSchema = accountDetailsSchema.extend({
  /**
   * The balance the changes were made from. Left as it was, the balance stays whatever it is now,
   * so a transfer made meanwhile is kept; changed, it is refused if money moved meanwhile.
   */
  expectedBalance: z.number(),
});

const transferRequestSchema = z.object({
  fromId: z.string(),
  toId: z.string(),
  /** Amount to move, in cents of `currency`. */
  amount: z.number(),
  currency: currencySchema,
  label: z.string(),
});

export type NewAccount = z.infer<typeof newAccountSchema>;
type AccountDetails = z.infer<typeof accountDetailsSchema>;
export type AccountChanges = z.infer<typeof accountChangesSchema>;
export type TransferRequest = z.infer<typeof transferRequestSchema>;

const ACCOUNT_ERRORS = ["invalid-details", "duplicate-account", "unknown-account", "balance-changed"] as const;
const DELETE_ERRORS = ["balance-not-zero"] as const;
export const LABEL_MAX_LENGTH = 100;

const TRANSFER_ERRORS = [
  "invalid-label",
  "unknown-account",
  "same-account",
  "invalid-amount",
  "amount-too-small",
  "insufficient-funds",
  "balance-too-large",
] as const;

// What crosses the network is checked on arrival: a request on the API's side, a refusal on the app's.
export const accountErrorSchema = z.enum(ACCOUNT_ERRORS);
export const newAccountErrorSchema = accountErrorSchema.exclude(["unknown-account", "balance-changed"]);
export const deleteErrorSchema = z.enum(DELETE_ERRORS);
export const transferErrorSchema = z.enum(TRANSFER_ERRORS);

export type AccountError = z.infer<typeof accountErrorSchema>;
export type NewAccountError = z.infer<typeof newAccountErrorSchema>;
export type DeleteError = z.infer<typeof deleteErrorSchema>;
export type TransferError = z.infer<typeof transferErrorSchema>;

export const isNewAccount = (value: unknown): value is NewAccount => newAccountSchema.safeParse(value).success;
export const isAccountChanges = (value: unknown): value is AccountChanges =>
  accountChangesSchema.safeParse(value).success;
export const isTransferRequest = (value: unknown): value is TransferRequest =>
  transferRequestSchema.safeParse(value).success;

// Measured once trimmed, as it is stored and as the form measures it.
const isValidName = (name: string) => name.trim() !== "" && name.trim().length <= NAME_MAX_LENGTH;

/**
 * The interface validates the same things for a better experience, but it is
 * not the authority: nothing malformed gets in, whoever the caller is.
 */
function areValidDetails({ ownerId, firstName, lastName, balance }: AccountDetails): boolean {
  return (
    OWNER_ID_PATTERN.test(ownerId) &&
    isValidName(firstName) &&
    isValidName(lastName) &&
    Number.isSafeInteger(balance) &&
    balance <= MAX_CENTS &&
    balance >= 0
  );
}

export function createAccount(
  accounts: readonly Account[],
  details: NewAccount,
  context: Context,
): Result<Account[], NewAccountError> {
  if (!areValidDetails(details) || !CURRENCIES.includes(details.currency)) return err("invalid-details");
  if (hasAccountIn(accounts, details.ownerId, details.currency)) return err("duplicate-account");

  const { ownerId, firstName, lastName, currency, balance } = details;
  const account: Account = {
    id: context.newId(),
    ownerId,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    currency,
    balance,
    transactions: [],
    updatedAt: context.now,
  };
  return ok([...accounts, account]);
}

/**
 * Applies the changes to an account. A different balance is recorded as an
 * adjustment, so the history explains every change since the account was opened.
 */
export function updateAccount(
  accounts: readonly Account[],
  id: string,
  changes: AccountChanges,
  context: Context,
): Result<Account[], AccountError> {
  const account = accounts.find((candidate) => candidate.id === id);
  if (!account) return err("unknown-account");
  if (!areValidDetails(changes)) return err("invalid-details");
  if (hasAccountIn(accounts, changes.ownerId, account.currency, id)) return err("duplicate-account");

  const balanceEdited = changes.balance !== changes.expectedBalance;
  // A new balance typed over one that has moved since would undo that move.
  if (balanceEdited && account.balance !== changes.expectedBalance) return err("balance-changed");
  const balance = balanceEdited ? changes.balance : account.balance;

  const difference = balance - account.balance;
  const adjustment: Transaction[] =
    difference === 0
      ? []
      : [
          {
            id: context.newId(),
            type: difference > 0 ? "credit" : "debit",
            amount: Math.abs(difference),
            exchange: null,
            balanceAfter: balance,
            counterparty: null,
            counterpartyId: null,
            label: "Balance adjustment",
            date: context.now,
          },
        ];

  const updated: Account = {
    ...account,
    ownerId: changes.ownerId,
    firstName: changes.firstName.trim(),
    lastName: changes.lastName.trim(),
    balance,
    transactions: [...account.transactions, ...adjustment],
    updatedAt: context.now,
  };
  return ok(accounts.map((candidate) => (candidate.id === id ? updated : candidate)));
}

/** Only an account that holds no money can be closed: deleting one that does would make the money vanish. */
export const canClose = (account: AccountSummary): boolean => account.balance === 0;

export function deleteAccount(accounts: readonly Account[], id: string): Result<Account[], DeleteError> {
  if (accounts.some((account) => account.id === id && !canClose(account))) return err("balance-not-zero");
  return ok(accounts.filter((account) => account.id !== id));
}

/** A transfer the rules accept: the two accounts, and what each one loses or gains in its own currency. */
interface TransferQuote<A extends AccountSummary> {
  from: A;
  to: A;
  debit: Cents;
  credit: Cents;
}

/**
 * What each side of a transfer loses or gains in its own currency. The paying side is rounded up
 * and the receiving side down, so no sequence of transfers, however small, can create money.
 * The remainder, under a cent, is credited to no account: a real ledger would book it to the bank's own.
 */
export function debitOf(amount: Cents, currency: Currency, from: AccountSummary): Cents {
  return convert(amount, currency, from.currency, "up");
}

export function creditOf(amount: Cents, currency: Currency, to: AccountSummary): Cents {
  return convert(amount, currency, to.currency, "down");
}

/**
 * Decides whether a transfer can happen, without making it. The form uses it
 * to refuse a transfer before the review, with the very rules that execute it.
 */
export function quoteTransfer<A extends AccountSummary>(
  accounts: readonly A[],
  { fromId, toId, amount, currency }: Omit<TransferRequest, "label">,
): Result<TransferQuote<A>, TransferError> {
  if (fromId === toId) return err("same-account");
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_CENTS) return err("invalid-amount");

  // The paying side is judged first, so the form can warn of an overdraft before a destination is chosen.
  const from = accounts.find((account) => account.id === fromId);
  if (!from) return err("unknown-account");
  const debit = debitOf(amount, currency, from);
  // Worth less than a cent to the payer, an amount would be charged a whole cent, many times its value.
  if (convert(amount, currency, from.currency, "down") < 1) return err("amount-too-small");
  if (debit > from.balance) return err("insufficient-funds");

  const to = accounts.find((account) => account.id === toId);
  if (!to) return err("unknown-account");
  const credit = creditOf(amount, currency, to);
  // Worth less than a cent to the receiver, it would be credited nothing.
  if (credit < 1) return err("amount-too-small");
  // A conversion into a currency of many units per dollar can multiply an amount: the result must stay one the bank holds.
  if (to.balance + credit > MAX_CENTS) return err("balance-too-large");

  return ok({ from, to, debit, credit });
}

/**
 * Moves money between two accounts. The amount is converted to the currency
 * of each account; both sides are updated together or not at all.
 */
export function transferFunds(
  accounts: readonly Account[],
  request: TransferRequest,
  context: Context,
): Result<Account[], TransferError> {
  if (request.label.length > LABEL_MAX_LENGTH) return err("invalid-label");
  const quote = quoteTransfer(accounts, request);
  if (!quote.ok) return quote;

  const { from, to, debit, credit } = quote.value;
  const { fromId, toId, amount, currency, label } = request;

  const operation = { label, date: context.now };
  // The rate is recorded with each side: rates change, and the history must still explain the balance.
  const exchangeFor = (account: Account) =>
    currency === account.currency ? null : { amount, currency, rate: exchangeRate(currency, account.currency) };
  const debited: Account = {
    ...from,
    balance: from.balance - debit,
    updatedAt: context.now,
    transactions: [
      ...from.transactions,
      {
        ...operation,
        id: context.newId(),
        type: "debit",
        amount: debit,
        exchange: exchangeFor(from),
        balanceAfter: from.balance - debit,
        counterparty: accountLabel(to),
        counterpartyId: to.id,
      },
    ],
  };
  const credited: Account = {
    ...to,
    balance: to.balance + credit,
    updatedAt: context.now,
    transactions: [
      ...to.transactions,
      {
        ...operation,
        id: context.newId(),
        type: "credit",
        amount: credit,
        exchange: exchangeFor(to),
        balanceAfter: to.balance + credit,
        counterparty: accountLabel(from),
        counterpartyId: from.id,
      },
    ],
  };

  return ok(
    accounts.map((account) => {
      if (account.id === fromId) return debited;
      if (account.id === toId) return credited;
      return account;
    }),
  );
}
