import type { Account } from "@/domain/account";
import type { Context } from "@/domain/bank";

export const NOW = "2026-03-15T10:30:00.000Z";

/** A context with a fixed clock and predictable ids: "id-1", "id-2"... */
export function testContext(now = NOW): Context {
  let sequence = 0;
  return { now, newId: () => `id-${++sequence}` };
}

export const john: Account = {
  id: "1",
  ownerId: "583920475",
  firstName: "John",
  lastName: "Doe",
  currency: "USD",
  balance: 150000,
  transactions: [],
  updatedAt: null,
};

export const jane: Account = {
  id: "2",
  ownerId: "194752680",
  firstName: "Jane",
  lastName: "Doe",
  currency: "EUR",
  balance: 200000,
  transactions: [],
  updatedAt: null,
};

export const JOHN_LABEL = "John Doe · 583920475 · USD";
export const JANE_LABEL = "Jane Doe · 194752680 · EUR";
