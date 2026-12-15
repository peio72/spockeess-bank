import { z } from "zod";
import { CURRENCIES, type Currency } from "./currency";

/**
 * Each schema is the single source of its type: it checks what arrives from outside the program
 * (an API answer), and `z.infer` gives the type the code uses. Amounts are integer cents.
 */

/** A currency the bank knows. */
export const currencySchema = z.enum(CURRENCIES);

/** ISO 8601 timestamp. */
const timestamp = z.string().refine((value) => !Number.isNaN(Date.parse(value)));

/** A transfer ordered in another currency than the account's: what was asked, and the rate applied. */
const exchangeSchema = z.object({
  amount: z.int(),
  currency: currencySchema,
  /** Units of the account currency for one unit of `currency`, as it was at the time. */
  rate: z.number().positive(),
});

const transactionSchema = z.object({
  id: z.string(),
  type: z.enum(["credit", "debit"]),
  /** What the account gained or lost, in the account currency: the step from the previous balance. */
  amount: z.int(),
  /** Null when the operation was made in the account currency. Kept because rates change. */
  exchange: exchangeSchema.nullable(),
  /** Balance of the account right after the operation, in the account currency. */
  balanceAfter: z.int(),
  /**
   * Label of the other account as it was at the time, or null for a manual
   * adjustment. A snapshot keeps the history readable once that account is deleted.
   */
  counterparty: z.string().nullable(),
  /** Id of the other account, to reach it while it exists; null for a manual adjustment. */
  counterpartyId: z.string().nullable(),
  label: z.string(),
  date: timestamp,
});

export const accountSchema = z.object({
  id: z.string(),
  /** Nine digits. A string, because it is an identifier and may start with a zero. */
  ownerId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  /** Fixed when the account is opened. */
  currency: currencySchema,
  balance: z.int(),
  /** Oldest first. */
  transactions: z.array(transactionSchema),
  /** Timestamp of the last change, null for an untouched seeded account. */
  updatedAt: timestamp.nullable(),
});

export type Transaction = z.infer<typeof transactionSchema>;
export type Account = z.infer<typeof accountSchema>;

/** An account without its history: what a page needs to list accounts or pick one. */
export type AccountSummary = Omit<Account, "transactions">;

/** Leaves the history on the server: a list of accounts needs none of it, and it grows with every transfer. */
export function withoutHistory({ transactions: _history, ...summary }: Account): AccountSummary {
  return summary;
}

export const OWNER_ID_PATTERN = /^\d{9}$/;
export const NAME_MAX_LENGTH = 50;

/**
 * Tells whether a value received from outside the program (an API answer) is an account, down to
 * its history: every value the interface converts, formats or dates is checked, so none can crash it.
 */
export const isAccount = (value: unknown): value is Account => accountSchema.safeParse(value).success;

/** "John Doe · 583920475 · USD": the name first, as it is recognised; the ID tells namesakes apart. */
export function accountLabel(account: Pick<Account, "ownerId" | "firstName" | "lastName" | "currency">): string {
  return `${account.firstName} ${account.lastName} · ${account.ownerId} · ${account.currency}`;
}

/**
 * An owner holds at most one account per currency: several currencies are the natural case, and the label
 * "name · owner ID · currency" then names a single account. `exceptId` skips the account being edited.
 */
export function hasAccountIn(
  accounts: readonly Account[],
  ownerId: string,
  currency: Currency,
  exceptId?: string,
): boolean {
  return accounts.some(
    (account) => account.ownerId === ownerId && account.currency === currency && account.id !== exceptId,
  );
}

/** Picks a random nine-digit owner id that is not taken yet. The caller supplies the randomness, as it does the clock. */
export function generateOwnerId(takenOwnerIds: readonly string[], random: () => number): string {
  const taken = new Set(takenOwnerIds);
  for (;;) {
    const candidate = Math.floor(random() * 1_000_000_000)
      .toString()
      .padStart(9, "0");
    if (!taken.has(candidate)) return candidate;
  }
}
