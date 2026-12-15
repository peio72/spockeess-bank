import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { ErrorScreen } from "./ErrorScreen";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("ErrorScreen", () => {
  it("reports the error and offers to load the page again", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    const error = new Error("boom");
    renderWithProviders(<ErrorScreen error={error} retry={retry} />);

    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeVisible();
    expect(console.error).toHaveBeenCalledWith(error);

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
