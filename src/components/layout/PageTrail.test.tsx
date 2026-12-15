import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setPathname } from "@/test/nextNavigation";
import { PageTrail } from "./PageTrail";

const trail = () => within(screen.getByRole("navigation", { name: "Breadcrumb" }));

describe("PageTrail", () => {
  it("names a top-level page alone", () => {
    setPathname("/transfer");
    render(<PageTrail />);

    expect(trail().getByText("Transfer funds")).toHaveAttribute("aria-current", "page");
    expect(trail().queryByRole("link")).not.toBeInTheDocument();
  });

  it.each([
    ["/accounts/new", "Create account"],
    ["/accounts/42", "Account details"],
    ["/accounts/42/edit", "Edit account"],
  ])("leads back to the accounts from %s", (path, title) => {
    setPathname(path);
    render(<PageTrail />);

    expect(trail().getByRole("link", { name: "Accounts" })).toHaveAttribute("href", "/accounts");
    expect(trail().getByText(title)).toHaveAttribute("aria-current", "page");
  });

  it("does not link the accounts to themselves", () => {
    setPathname("/accounts");
    render(<PageTrail />);

    expect(trail().getByText("Accounts")).toHaveAttribute("aria-current", "page");
    expect(trail().queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows nothing on a page it does not know", () => {
    setPathname("/nowhere");
    render(<PageTrail />);

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
