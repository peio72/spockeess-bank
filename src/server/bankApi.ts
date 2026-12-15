import "server-only";
import { z } from "zod";
import { type Account, accountSchema } from "@/domain/account";
import {
  type AccountChanges,
  type AccountError,
  accountErrorSchema,
  type DeleteError,
  deleteErrorSchema,
  type NewAccount,
  type NewAccountError,
  newAccountErrorSchema,
  type TransferError,
  type TransferRequest,
  transferErrorSchema,
} from "@/domain/bank";
import { err, ok, type Result } from "@/domain/result";

/**
 * The app's only way to the bank: every read and write goes through the API, from the server.
 * What the API answers is input from outside, so it is checked before anything uses it.
 */

/** The mock API that `npm run dev` starts, unless the environment names another. */
const API_URL = process.env.BANK_API_URL ?? "http://127.0.0.1:4000";

/** How long the bank has to answer: a request that hangs fails like one that cannot be sent. */
const TIMEOUT_MS = 10_000;

async function call(method: string, path: string, body?: unknown): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    // A render Next abandons aborts its requests: that is not the API being down.
    if (typeof cause === "object" && cause !== null && "name" in cause && cause.name === "AbortError") throw cause;
    throw new Error(`The bank API cannot be reached at ${API_URL}: \`npm run dev\` starts it with the app.`, { cause });
  }
}

const failure = (response: Response) => new Error(`The bank API answered ${response.status} to ${response.url}`);

/** The body of a successful answer, once its schema has checked its shape. */
async function read<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  if (!response.ok) throw failure(response);
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) throw new Error(`The bank API sent an unexpected answer to ${response.url}`);
  return parsed.data;
}

/** The code of a refusal by the rules. Any other error answer is a failure, not a refusal. */
async function refusal<E>(response: Response, codes: z.ZodType<E>): Promise<E> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = z.object({ error: codes }).safeParse(body);
  if (!parsed.success) throw failure(response);
  return parsed.data.error;
}

const path = (id: string) => `/accounts/${encodeURIComponent(id)}`;

export async function getAccounts(): Promise<Account[]> {
  return read(await call("GET", "/accounts"), z.array(accountSchema));
}

/** The account, or undefined when there is none with this id. */
export async function getAccount(id: string): Promise<Account | undefined> {
  const response = await call("GET", path(id));
  return response.status === 404 ? undefined : read(response, accountSchema);
}

export async function createAccount(details: NewAccount): Promise<Result<Account, NewAccountError>> {
  const response = await call("POST", "/accounts", details);
  return response.ok ? ok(await read(response, accountSchema)) : err(await refusal(response, newAccountErrorSchema));
}

export async function updateAccount(id: string, changes: AccountChanges): Promise<Result<Account, AccountError>> {
  const response = await call("PUT", path(id), changes);
  return response.ok ? ok(await read(response, accountSchema)) : err(await refusal(response, accountErrorSchema));
}

/** Closing an account that is already gone is no error: the outcome is the one asked for. */
export async function deleteAccount(id: string): Promise<Result<null, DeleteError>> {
  const response = await call("DELETE", path(id));
  return response.ok || response.status === 404 ? ok(null) : err(await refusal(response, deleteErrorSchema));
}

export async function transferFunds(request: TransferRequest): Promise<Result<null, TransferError>> {
  const response = await call("POST", "/transfers", request);
  return response.ok ? ok(null) : err(await refusal(response, transferErrorSchema));
}
