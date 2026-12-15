import { beforeEach, describe, expect, it, vi } from "vitest";
import { installBankApi } from "@/test/bankApi";
import { deleteAccount } from "./actions";
import { getAccount, getAccounts, transferFunds } from "./bankApi";

let bank: ReturnType<typeof installBankApi>;
beforeEach(() => {
  bank = installBankApi();
});

/** Makes the API answer every request with this status and body. */
const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(body), { status }));

describe("the bank API client", () => {
  it("reads the accounts, and one account", async () => {
    expect(await getAccounts()).toHaveLength(100);
    expect(await getAccount("2")).toMatchObject({ firstName: "Jane" });
    expect(await getAccount("nope")).toBeUndefined();
  });

  it("hands a refusal of the rules back as a value", async () => {
    const tooMuch = { fromId: "1", toId: "2", amount: 150001, currency: "USD", label: "" } as const;
    expect(await transferFunds(tooMuch)).toEqual({ ok: false, error: "insufficient-funds" });
  });

  it("deletes an account, and takes one already gone as deleted", async () => {
    bank.empty("1");
    expect(await deleteAccount("1")).toEqual({ ok: true, value: null });
    expect(bank.accounts().some((account) => account.id === "1")).toBe(false);
    expect(await deleteAccount("1")).toEqual({ ok: true, value: null });
  });

  it("hands back the refusal to delete an account that holds money", async () => {
    expect(await deleteAccount("2")).toEqual({ ok: false, error: "balance-not-zero" });
  });

  it("does not trust an answer of the wrong shape", async () => {
    answer(200, [{ id: "1" }]);
    await expect(getAccounts()).rejects.toThrow("unexpected answer");
  });

  it("takes an error that is not a refusal of the rules for a failure", async () => {
    answer(500, { error: "boom" });
    await expect(getAccount("1")).rejects.toThrow("answered 500");
    await expect(transferFunds({ fromId: "1", toId: "2", amount: 1, currency: "USD", label: "" })).rejects.toThrow(
      "answered 500",
    );
    await expect(deleteAccount("1")).rejects.toThrow("answered 500");
  });

  it("says where it looked when the API cannot be reached", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });
    await expect(getAccounts()).rejects.toThrow("cannot be reached at http://127.0.0.1:4000");
  });

  it("lets an aborted request through as it is", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new DOMException("This operation was aborted", "AbortError");
    });
    await expect(getAccounts()).rejects.toMatchObject({ name: "AbortError" });
  });
});
