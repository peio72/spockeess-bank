import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { router } from "@/test/nextNavigation";
import { ENTER_ANIMATION_MS, SplashScreen } from "./SplashScreen";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SplashScreen", () => {
  it("names the bank under a single heading and says what it is", () => {
    render(<SplashScreen />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Spockeess Bank");
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByText(/every visitor manages the same accounts/)).toBeVisible();
  });

  it("plays the logo animation, then opens the dashboard", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SplashScreen />);

    await user.click(screen.getByRole("button", { name: "Open the bank" }));

    expect(screen.getByRole("button", { name: "Open the bank" })).toBeDisabled();
    expect(router.push).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(ENTER_ANIMATION_MS));

    expect(router.push).toHaveBeenCalledExactlyOnceWith("/dashboard");
  });

  it("waits for a new click when Next shows the page again, as after logging out", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    // Next keeps a page it leaves inside a hidden <Activity>, and shows it again on return.
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <SplashScreen />
      </Activity>
    );
    const { rerender } = render(page("visible"));
    await user.click(screen.getByRole("button", { name: "Open the bank" }));
    await act(() => vi.advanceTimersByTimeAsync(ENTER_ANIMATION_MS));

    rerender(page("hidden"));
    rerender(page("visible"));
    await act(() => vi.advanceTimersByTimeAsync(ENTER_ANIMATION_MS));

    expect(router.push).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Open the bank" })).toBeEnabled();
  });

  it("does not navigate if the page is left during the animation", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = render(<SplashScreen />);

    await user.click(screen.getByRole("button", { name: "Open the bank" }));
    unmount();
    await act(() => vi.advanceTimersByTimeAsync(ENTER_ANIMATION_MS));

    expect(router.push).not.toHaveBeenCalled();
  });

  it("skips the animation for a visitor who asked for reduced motion", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SplashScreen />);

    await user.click(screen.getByRole("button", { name: "Open the bank" }));
    await act(() => vi.advanceTimersByTimeAsync(0));

    expect(router.push).toHaveBeenCalledExactlyOnceWith("/dashboard");
    vi.unstubAllGlobals();
  });
});
