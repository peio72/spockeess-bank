import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { setPathname } from "@/test/nextNavigation";
import { NavDrawer } from "./NavDrawer";

const nav = () => within(screen.getByRole("navigation", { name: "Main" }));

describe("NavDrawer", () => {
  it("renders the menu entries as real links", () => {
    render(<NavDrawer open onOpen={() => {}} onClose={() => {}} />);

    expect(nav().getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(nav().getByRole("link", { name: "Accounts" })).toHaveAttribute("href", "/accounts");
    expect(nav().getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/accounts/new");
    expect(nav().getByRole("link", { name: "Transfer funds" })).toHaveAttribute("href", "/transfer");
    expect(nav().getByRole("link", { name: "Log out" })).toHaveAttribute("href", "/");
    expect(nav().getAllByRole("link")).toHaveLength(5);
  });

  it("keeps the links named when collapsed to icons", () => {
    render(<NavDrawer open={false} onOpen={() => {}} onClose={() => {}} />);

    expect(nav().getByRole("link", { name: "Accounts" })).toBeInTheDocument();
  });

  it("marks the current page, and only it", () => {
    setPathname("/transfer");
    render(<NavDrawer open onOpen={() => {}} onClose={() => {}} />);

    expect(nav().getByRole("link", { name: "Transfer funds" })).toHaveAttribute("aria-current", "page");
    expect(nav().getByRole("link", { name: "Accounts" })).not.toHaveAttribute("aria-current");
  });

  it("is headed by the logo, which leads to the dashboard and is named once there is room", () => {
    const { rerender } = render(<NavDrawer open={false} onOpen={() => {}} onClose={() => {}} />);
    const logo = screen.getByRole("link", { name: "Spockeess Bank, dashboard" });

    expect(logo).toHaveAttribute("href", "/dashboard");
    expect(logo).not.toHaveTextContent("Spockeess Bank");

    rerender(<NavDrawer open onOpen={() => {}} onClose={() => {}} />);
    expect(screen.getByRole("link", { name: "Spockeess Bank, dashboard" })).toHaveTextContent("Spockeess Bank");
  });

  it.each(["/accounts/42", "/accounts/42/edit"])("highlights the accounts section on %s", (path) => {
    setPathname(path);
    render(<NavDrawer open onOpen={() => {}} onClose={() => {}} />);

    expect(screen.getByRole("link", { name: "Accounts" })).toHaveClass("Mui-selected");
    expect(screen.getByRole("link", { name: "Create account" })).not.toHaveClass("Mui-selected");
  });

  it("leaves the width of the screen to choose, in CSS, until the user does", () => {
    render(<NavDrawer open={null} onOpen={() => {}} onClose={() => {}} />);

    // The window of jsdom is 1024 pixels wide, under the width that shows the labels: the stylesheet shows a rail.
    expect(screen.getByRole("button", { name: "Expand the menu" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Collapse the menu" })).not.toBeInTheDocument();
    expect(screen.getByText("Spockeess Bank")).not.toBeVisible();
  });

  it("names its icons with a tooltip while collapsed", () => {
    render(<NavDrawer open={false} onOpen={() => {}} onClose={() => {}} />);

    expect(screen.getByRole("link", { name: "Transfer funds" })).toHaveAttribute("title", "Transfer funds");
  });

  describe("as an overlay, on a narrow screen", () => {
    it("is absent until opened", () => {
      render(<NavDrawer open={false} overlay onOpen={() => {}} onClose={() => {}} />);

      expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
    });

    it("shows its labels and closes once a page is chosen", async () => {
      const onClose = vi.fn();
      render(<NavDrawer open overlay onOpen={() => {}} onClose={onClose} />);
      const link = nav().getByRole("link", { name: "Transfer funds" });
      // jsdom does not navigate: only the click handler is under test.
      link.addEventListener("click", (event) => event.preventDefault());

      expect(link).not.toHaveAttribute("title");
      await userEvent.setup().click(link);

      expect(onClose).toHaveBeenCalledOnce();
    });

    it("closes with the Escape key", async () => {
      const onClose = vi.fn();
      render(<NavDrawer open overlay onOpen={() => {}} onClose={onClose} />);

      await userEvent.setup().keyboard("{Escape}");

      expect(onClose).toHaveBeenCalledOnce();
    });
  });
});
