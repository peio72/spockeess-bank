import { describe, expect, it } from "vitest";
import { ROUTES, routeOf } from "./routes";

describe("ROUTES", () => {
  it("puts the account id in the path, encoded", () => {
    expect(ROUTES.viewAccount("42")).toBe("/accounts/42");
    expect(ROUTES.editAccount("a b&c")).toBe("/accounts/a%20b%26c/edit");
    expect(ROUTES.transferTo("42")).toBe("/transfer?to=42");
  });
});

describe("routeOf", () => {
  it.each([
    ["/accounts", "/accounts"],
    ["/accounts/new", "/accounts/new"],
    ["/accounts/42", "/accounts/[id]"],
    ["/accounts/42/edit", "/accounts/[id]/edit"],
    ["/transfer", "/transfer"],
  ])("knows %s as %s", (pathname, route) => {
    expect(routeOf(pathname)).toBe(route);
  });

  it.each(["/", "/nowhere", "/accounts/42/more", "/accounts/new/edit"])("knows no page at %s", (pathname) => {
    expect(routeOf(pathname)).toBeUndefined();
  });
});
