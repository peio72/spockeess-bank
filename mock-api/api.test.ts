import { describe, expect, it } from "vitest";
import { type Account, isAccount } from "../src/domain/account";
import { SEED_ACCOUNTS } from "../src/domain/seed";
import { NOW, testContext } from "../src/test/fixtures";
import { createBankApi } from "./api";

const NEW_ACCOUNT = { ownerId: "123456789", firstName: "Ada", lastName: "Lovelace", currency: "EUR", balance: 5000 };
const JOHN_CHANGES = {
  ownerId: "583920475",
  firstName: "John",
  lastName: "Doe",
  balance: 100000,
  expectedBalance: 150000,
};

function setUp() {
  const context = testContext();
  const handle = createBankApi(() => context);
  const account = (id: string): Account => {
    const { body } = handle({ method: "GET", path: `/accounts/${id}`, body: undefined });
    if (!isAccount(body)) throw new Error(`No account ${id}`);
    return body;
  };
  return { handle, account };
}

describe("the mock bank API", () => {
  it("starts with the demo accounts", () => {
    const { handle } = setUp();
    expect(handle({ method: "GET", path: "/accounts", body: undefined })).toEqual({
      status: 200,
      body: SEED_ACCOUNTS,
    });
  });

  it("serves one account, and a 404 for an unknown one", () => {
    const { handle } = setUp();
    expect(handle({ method: "GET", path: "/accounts/1", body: undefined }).body).toMatchObject({ firstName: "John" });
    expect(handle({ method: "GET", path: "/accounts/nope", body: undefined })).toEqual({
      status: 404,
      body: { error: "unknown-account" },
    });
  });

  it("opens an account and lists it", () => {
    const { handle, account } = setUp();
    const created = handle({ method: "POST", path: "/accounts", body: NEW_ACCOUNT });

    expect(created).toEqual({
      status: 201,
      body: { ...NEW_ACCOUNT, id: "id-1", transactions: [], updatedAt: NOW },
    });
    expect(account("id-1")).toMatchObject({ firstName: "Ada" });
  });

  it("refuses an account whose details break the rules, or a second one of an owner in a currency", () => {
    const { handle } = setUp();
    expect(handle({ method: "POST", path: "/accounts", body: { ...NEW_ACCOUNT, ownerId: "12" } })).toEqual({
      status: 422,
      body: { error: "invalid-details" },
    });
    expect(
      handle({ method: "POST", path: "/accounts", body: { ...NEW_ACCOUNT, ownerId: "583920475", currency: "USD" } }),
    ).toEqual({ status: 409, body: { error: "duplicate-account" } });
  });

  it("answers 400 to a body of the wrong shape", () => {
    const { handle } = setUp();
    for (const request of [
      { method: "POST", path: "/accounts", body: { ...NEW_ACCOUNT, currency: "XYZ" } },
      { method: "PUT", path: "/accounts/1", body: { ownerId: 583920475 } },
      { method: "POST", path: "/transfers", body: undefined },
    ]) {
      expect(handle(request)).toEqual({ status: 400, body: { error: "bad-request" } });
    }
  });

  it("changes an account, recording a new balance as an adjustment", () => {
    const { handle, account } = setUp();
    const response = handle({ method: "PUT", path: "/accounts/1", body: JOHN_CHANGES });

    expect(response.status).toBe(200);
    expect(account("1")).toMatchObject({ balance: 100000, transactions: [{ label: "Balance adjustment" }] });
  });

  it("refuses to change an unknown account, or to give an owner a second account in a currency", () => {
    const { handle } = setUp();
    expect(handle({ method: "PUT", path: "/accounts/nope", body: JOHN_CHANGES })).toEqual({
      status: 404,
      body: { error: "unknown-account" },
    });
    handle({ method: "POST", path: "/accounts", body: { ...NEW_ACCOUNT, currency: "USD" } });
    expect(handle({ method: "PUT", path: "/accounts/1", body: { ...JOHN_CHANGES, ownerId: "123456789" } })).toEqual({
      status: 409,
      body: { error: "duplicate-account" },
    });
  });

  it("closes an account once it holds no money", () => {
    const { handle } = setUp();
    expect(handle({ method: "DELETE", path: "/accounts/1", body: undefined })).toEqual({
      status: 422,
      body: { error: "balance-not-zero" },
    });

    handle({ method: "PUT", path: "/accounts/1", body: { ...JOHN_CHANGES, balance: 0 } });
    expect(handle({ method: "DELETE", path: "/accounts/1", body: undefined })).toEqual({ status: 204 });
    expect(handle({ method: "GET", path: "/accounts/1", body: undefined }).status).toBe(404);
    expect(handle({ method: "DELETE", path: "/accounts/1", body: undefined }).status).toBe(404);
  });

  it("moves money between two accounts, converting it", () => {
    const { handle, account } = setUp();
    const transfer = { fromId: "1", toId: "2", amount: 10000, currency: "USD", label: "Rent" };

    expect(handle({ method: "POST", path: "/transfers", body: transfer })).toEqual({ status: 204 });
    expect(account("1").balance).toBe(150000 - 10000);
    expect(account("2").transactions.at(-1)).toMatchObject({ type: "credit", label: "Rent" });
  });

  it("refuses a transfer the rules forbid, and moves nothing", () => {
    const { handle, account } = setUp();
    const tooMuch = { fromId: "1", toId: "2", amount: 150001, currency: "USD", label: "" };

    expect(handle({ method: "POST", path: "/transfers", body: tooMuch })).toEqual({
      status: 422,
      body: { error: "insufficient-funds" },
    });
    expect(handle({ method: "POST", path: "/transfers", body: { ...tooMuch, toId: "nope", amount: 1 } })).toEqual({
      status: 404,
      body: { error: "unknown-account" },
    });
    expect(account("1").balance).toBe(150000);
  });

  it("goes back to the demo data, when it is allowed to", () => {
    const { handle } = setUp();
    expect(handle({ method: "POST", path: "/reset", body: undefined }).status).toBe(404);

    const forTests = createBankApi(() => testContext(), { allowReset: true });
    forTests({ method: "DELETE", path: "/accounts/1", body: undefined });
    expect(forTests({ method: "POST", path: "/reset", body: undefined })).toEqual({ status: 204 });
    expect(forTests({ method: "GET", path: "/accounts", body: undefined }).body).toEqual(SEED_ACCOUNTS);
    expect(forTests({ method: "GET", path: "/reset", body: undefined }).status).toBe(405);
  });

  it("refuses any request sent from a web page, and changes nothing", () => {
    const { handle, account } = setUp();
    const origin = "https://any.site";

    expect(handle({ method: "DELETE", path: "/accounts/1", body: undefined, origin })).toEqual({
      status: 403,
      body: { error: "forbidden" },
    });
    expect(handle({ method: "GET", path: "/accounts", body: undefined, origin }).status).toBe(403);
    expect(account("1").ownerId).toBe("583920475");
  });

  it("answers 404 to an unknown path and 405 to an unsupported method", () => {
    const { handle } = setUp();
    expect(handle({ method: "GET", path: "/nothing", body: undefined }).status).toBe(404);
    expect(handle({ method: "GET", path: "/accounts/1/more", body: undefined }).status).toBe(404);
    for (const [method, path] of [
      ["DELETE", "/accounts"],
      ["PATCH", "/accounts/1"],
      ["GET", "/transfers"],
    ] as const) {
      expect(handle({ method, path, body: undefined })).toEqual({ status: 405, body: { error: "method-not-allowed" } });
    }
  });
});
