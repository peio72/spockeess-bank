import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SnackbarProvider, useSnackbar } from "./SnackbarProvider";

function Trigger({ severity }: { severity?: "success" | "error" }) {
  const { showSnackbar } = useSnackbar();
  return (
    <button type="button" onClick={() => showSnackbar("Saved", severity)}>
      Notify
    </button>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

function setup(severity?: "success" | "error") {
  render(
    <SnackbarProvider>
      <Trigger severity={severity} />
    </SnackbarProvider>,
  );
  return userEvent.setup();
}

describe("SnackbarProvider", () => {
  it("shows nothing until a message is sent", () => {
    setup();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the message as an info alert by default", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", { name: "Notify" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Saved");
    expect(alert).toHaveClass("MuiAlert-colorInfo");
  });

  it("uses the requested severity", async () => {
    const user = setup("success");

    await user.click(screen.getByRole("button", { name: "Notify" }));

    expect(await screen.findByRole("alert")).toHaveClass("MuiAlert-colorSuccess");
  });

  it("keeps an error on screen when the user clicks elsewhere on the page", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <SnackbarProvider>
        <Trigger severity="error" />
      </SnackbarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Notify" }));
    await screen.findByRole("alert");
    await user.click(document.body);
    // Past any exit animation: an alert being closed would be gone by then.
    await act(() => vi.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole("alert")).toHaveTextContent("Saved");
  });

  it("can be dismissed", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", { name: "Notify" }));
    await user.click(await screen.findByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});

describe("useSnackbar", () => {
  it("throws when used outside of the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Trigger />)).toThrow("useSnackbar must be used within a SnackbarProvider");

    consoleError.mockRestore();
  });
});
