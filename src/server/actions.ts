"use server";

import { revalidatePath } from "next/cache";
import type { AccountChanges, NewAccount, TransferRequest } from "@/domain/bank";
import * as bank from "./bankApi";

/**
 * The writes the browser can ask for. A Server Action is a public endpoint that anyone can call
 * with anything: these only forward the request, and the API checks it against the rules.
 * After a change, every page is rendered afresh, including those the browser has already prefetched.
 */

const showChanges = () => revalidatePath("/", "layout");

export async function createAccount(details: NewAccount) {
  const result = await bank.createAccount(details);
  if (result.ok) showChanges();
  return result;
}

export async function updateAccount(id: string, changes: AccountChanges) {
  const result = await bank.updateAccount(id, changes);
  if (result.ok) showChanges();
  return result;
}

export async function deleteAccount(id: string) {
  const result = await bank.deleteAccount(id);
  if (result.ok) showChanges();
  return result;
}

export async function transferFunds(request: TransferRequest) {
  const result = await bank.transferFunds(request);
  if (result.ok) showChanges();
  return result;
}
