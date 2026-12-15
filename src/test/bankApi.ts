import { vi } from "vitest";
import { type Account, isAccount } from "@/domain/account";
import { createBankApi } from "../../mock-api/api";
import { testContext } from "./fixtures";

/**
 * Answers the app's requests with the mock API itself, in the test's process: a form under test goes
 * through its Server Action and the API client to the real rules, and only the network is left out.
 * Starts from the demo data.
 */
export function installBankApi() {
  // One context for the whole test, so ids stay distinct from one write to the next, as in the real API.
  const context = testContext();
  const handle = createBankApi(() => context);

  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    const answer = handle({ method: init?.method ?? "GET", path: new URL(url).pathname, body });
    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), { status: answer.status });
  });

  const accounts = (): Account[] => {
    const { body } = handle({ method: "GET", path: "/accounts", body: undefined });
    if (!Array.isArray(body) || !body.every(isAccount)) throw new Error("The API sent no accounts");
    return body;
  };
  const account = (id: string): Account => {
    const found = accounts().find((candidate) => candidate.id === id);
    if (!found) throw new Error(`No account ${id}`);
    return found;
  };

  /** Takes all the money out of an account, as an adjustment: only an empty account can be deleted. */
  const empty = (id: string) => {
    const { ownerId, firstName, lastName, balance } = account(id);
    const body = { ownerId, firstName, lastName, balance: 0, expectedBalance: balance };
    handle({ method: "PUT", path: `/accounts/${id}`, body });
  };

  return { send: handle, accounts, account, empty };
}
