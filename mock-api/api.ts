import type { Account } from "../src/domain/account";
import {
  type Context,
  createAccount,
  deleteAccount,
  isAccountChanges,
  isNewAccount,
  isTransferRequest,
  transferFunds,
  updateAccount,
} from "../src/domain/bank";
import type { Result } from "../src/domain/result";
import { SEED_ACCOUNTS } from "../src/domain/seed";

export interface ApiRequest {
  method: string;
  path: string;
  /** The parsed JSON body, or undefined when there is none. */
  body: unknown;
  /**
   * The page that sent the request. Only a browser sets it; the app's server never does,
   * so a request that carries one comes from a web page, which may be any site the user has open.
   */
  origin?: string;
}

export interface ApiResponse {
  status: number;
  /** Sent as JSON; none for a 204. */
  body?: unknown;
}

const noContent: ApiResponse = { status: 204 };
const notFound: ApiResponse = { status: 404, body: { error: "not-found" } };
const badRequest: ApiResponse = { status: 400, body: { error: "bad-request" } };
const forbidden: ApiResponse = { status: 403, body: { error: "forbidden" } };
const methodNotAllowed: ApiResponse = { status: 405, body: { error: "method-not-allowed" } };

/** A refusal of the rules, with its code: a missing account, a taken owner ID, or a request that cannot be honoured. */
function refusal(error: string): ApiResponse {
  const status = error === "unknown-account" ? 404 : error === "duplicate-account" ? 409 : 422;
  return { status, body: { error } };
}

/**
 * The bank's API, in memory: it stands in for a real backend. Each request is
 * handled synchronously from start to end, so two transfers can never interleave
 * and a refused one changes nothing. The rules are those of `src/domain`, the
 * same ones the app uses to warn as the user types.
 *
 * GET    /accounts          every account, with its history
 * POST   /accounts          opens an account                 201 | 409 | 422
 * GET    /accounts/:id      one account                      200 | 404
 * PUT    /accounts/:id      changes its details or balance   200 | 404 | 409 | 422
 * DELETE /accounts/:id      closes it, if it holds no money  204 | 404 | 422
 * POST   /transfers         moves money between two accounts 204 | 404 | 422
 * POST   /reset             back to the demo data, only with `allowReset`     204
 *
 * `allowReset` is for the end-to-end tests, which start each test from the demo data.
 */
export function createBankApi(context: () => Context, { allowReset = false } = {}) {
  let accounts: readonly Account[] = SEED_ACCOUNTS;

  const find = (id: string) => accounts.find((account) => account.id === id);

  /** Keeps the outcome of an accepted operation, and answers with `respond`; a refusal changes nothing. */
  const commit = <E extends string>(result: Result<Account[], E>, respond: () => ApiResponse): ApiResponse => {
    if (!result.ok) return refusal(result.error);
    accounts = result.value;
    return respond();
  };

  return function handle({ method, path, body, origin }: ApiRequest): ApiResponse {
    if (origin !== undefined) return forbidden;
    const [resource, id, ...rest] = path.split("/").filter(Boolean);
    if (rest.length > 0) return notFound;

    if (resource === "accounts" && id === undefined) {
      if (method === "GET") return { status: 200, body: accounts };
      if (method !== "POST") return methodNotAllowed;
      if (!isNewAccount(body)) return badRequest;
      // A new account is added at the end of the list.
      return commit(createAccount(accounts, body, context()), () => ({ status: 201, body: accounts.at(-1) }));
    }

    if (resource === "accounts" && id !== undefined) {
      if (!find(id)) return refusal("unknown-account");
      if (method === "GET") return { status: 200, body: find(id) };
      if (method === "DELETE") return commit(deleteAccount(accounts, id), () => noContent);
      if (method !== "PUT") return methodNotAllowed;
      if (!isAccountChanges(body)) return badRequest;
      return commit(updateAccount(accounts, id, body, context()), () => ({ status: 200, body: find(id) }));
    }

    if (resource === "transfers" && id === undefined) {
      if (method !== "POST") return methodNotAllowed;
      if (!isTransferRequest(body)) return badRequest;
      return commit(transferFunds(accounts, body, context()), () => noContent);
    }

    if (allowReset && resource === "reset" && id === undefined) {
      if (method !== "POST") return methodNotAllowed;
      accounts = SEED_ACCOUNTS;
      return noContent;
    }

    return notFound;
  };
}
