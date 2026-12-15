import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmationDialog } from "./ConfirmationDialog";

function setup(props: { pending?: boolean } = {}) {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(
    <ConfirmationDialog
      open
      title="Delete this account?"
      pending={props.pending}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      It cannot be undone.
    </ConfirmationDialog>,
  );
  return { onCancel, onConfirm, user: userEvent.setup() };
}

describe("ConfirmationDialog", () => {
  it("calls onConfirm only, when confirmed", async () => {
    const { onCancel, onConfirm, user } = setup();

    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("calls onCancel only, when cancelled", async () => {
    const { onCancel, onConfirm, user } = setup();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("cancels on Escape", async () => {
    const { onCancel, user } = setup();

    await user.keyboard("{Escape}");

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("cannot be dismissed while its action runs", async () => {
    const { onCancel, user } = setup({ pending: true });

    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
