import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { setPathname } from "@/test/nextNavigation";
import { AppShell } from "./AppShell";

describe("AppShell", () => {
  it("says where the page is in the app bar, and leaves the page heading to the page", () => {
    setPathname("/accounts/new");
    render(<AppShell year={2026}>content</AppShell>);

    expect(screen.getByRole("banner")).toHaveTextContent("Create account");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("renders the page inside the main landmark, with a banner and a footer around it", () => {
    render(<AppShell year={2026}>content</AppShell>);

    expect(screen.getByRole("main")).toHaveTextContent("content");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Copyright © 2026 Spockeess Bank");
  });

  it("starts the menu as a rail on a medium screen, then expands and collapses it", async () => {
    // The window of jsdom is 1024 pixels wide: a menu beside the page, under the width that shows its labels.
    const user = userEvent.setup();
    render(<AppShell year={2026}>content</AppShell>);
    expect(screen.queryByRole("button", { name: "Collapse the menu" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open the menu" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Expand the menu" }));
    expect(screen.queryByRole("button", { name: "Expand the menu" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Collapse the menu" }));
    expect(screen.getByRole("button", { name: "Expand the menu" })).toBeInTheDocument();
  });
});
