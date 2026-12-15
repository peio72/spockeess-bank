import { type Account, accountLabel } from "./account";
import { type Currency, convert } from "./currency";
import type { Cents } from "./money";

/** Totals across currencies are given in dollars, the pivot of the rate table. */
export const REPORTING_CURRENCY: Currency = "USD";

/** What the bank holds in one currency. */
export interface Holding {
  currency: Currency;
  accounts: number;
  /** In the currency itself. */
  balance: Cents;
  /** Part of the total assets, from 0 to 1. */
  share: number;
}

export interface RecentTransfer {
  /** Id of the debit transaction: one per transfer. */
  id: string;
  fromAccountId: string;
  from: string;
  /** Null once the account that was paid is deleted: its label stays, there is no page to open. */
  toAccountId: string | null;
  to: string;
  amount: Cents;
  currency: Currency;
  label: string;
  date: string;
}

export interface BankSummary {
  accounts: number;
  transfers: number;
  /**
   * What the paying accounts lost, converted to the reporting currency at today's rates and added up.
   * A report over time would convert each transfer at the rate of its day.
   */
  transferred: Cents;
  /** Every balance converted to the reporting currency. */
  totalAssets: Cents;
  /** Largest share first, held currencies only. */
  holdings: Holding[];
  /** Newest first. */
  recentTransfers: RecentTransfer[];
}

/**
 * The figures of the dashboard. A transfer is read from its debit side, the only one per transfer:
 * once the paying account is deleted, the transfer leaves the figures with it.
 */
export function summarize(accounts: readonly Account[], reportingCurrency: Currency, recent = 9): BankSummary {
  const totalAssets = accounts.reduce(
    (total, account) => total + convert(account.balance, account.currency, reportingCurrency),
    0,
  );

  const byCurrency = new Map<Currency, { accounts: number; balance: Cents }>();
  for (const account of accounts) {
    const held = byCurrency.get(account.currency) ?? { accounts: 0, balance: 0 };
    byCurrency.set(account.currency, { accounts: held.accounts + 1, balance: held.balance + account.balance });
  }
  const holdings = [...byCurrency]
    .map(([currency, held]) => ({
      currency,
      ...held,
      share: totalAssets === 0 ? 0 : convert(held.balance, currency, reportingCurrency) / totalAssets,
    }))
    .toSorted((a, b) => b.share - a.share);

  // A balance adjustment is a debit without a counterparty: it is not a transfer.
  const exists = new Set(accounts.map((account) => account.id));
  const transfers = accounts.flatMap((account) =>
    account.transactions.flatMap(({ id, type, counterparty, counterpartyId, amount, exchange, label, date }) =>
      type === "debit" && counterparty !== null
        ? [
            {
              id,
              fromAccountId: account.id,
              from: accountLabel(account),
              toAccountId: counterpartyId !== null && exists.has(counterpartyId) ? counterpartyId : null,
              to: counterparty,
              // As ordered, in the currency the user chose.
              amount: exchange?.amount ?? amount,
              currency: exchange?.currency ?? account.currency,
              debited: convert(amount, account.currency, reportingCurrency),
              label,
              date,
            },
          ]
        : [],
    ),
  );

  return {
    accounts: accounts.length,
    transfers: transfers.length,
    transferred: transfers.reduce((total, transfer) => total + transfer.debited, 0),
    totalAssets,
    holdings,
    recentTransfers: transfers
      .toSorted((a, b) => b.date.localeCompare(a.date))
      .slice(0, recent)
      .map(({ debited: _, ...transfer }) => transfer),
  };
}
