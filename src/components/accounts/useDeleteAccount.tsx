"use client";

import { type ReactNode, useCallback, useState } from "react";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { BANK_UNREACHABLE } from "@/components/ui/messages";
import { type AccountSummary, accountLabel } from "@/domain/account";
import { canClose } from "@/domain/bank";
import { useSnackbar } from "@/providers/SnackbarProvider";
import { deleteAccount } from "@/server/actions";

const NOT_EMPTY = "Transfer the money out of this account before deleting it";

/**
 * The deletion of an account, confirmed first, from wherever it is asked: `askToDelete` opens
 * the confirmation, which the caller renders. `onDeleted` runs once the bank has deleted it.
 */
export function useDeleteAccount(onDeleted?: () => void): {
  askToDelete: (account: AccountSummary) => void;
  confirmation: ReactNode;
} {
  const { showSnackbar } = useSnackbar();
  // Kept apart from `open`, so the dialog still names the account while it fades out.
  const [account, setAccount] = useState<AccountSummary | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    if (!account) return;
    setPending(true);
    try {
      // The action has the pages rendered again, without the account.
      const result = await deleteAccount(account.id);
      if (result.ok) {
        showSnackbar("Account deleted successfully", "success");
        onDeleted?.();
      } else {
        // Money reached the account while the confirmation was open.
        showSnackbar(NOT_EMPTY, "error");
      }
    } catch {
      showSnackbar(BANK_UNREACHABLE, "error");
    }
    setPending(false);
    setOpen(false);
  };

  const confirmation = (
    <ConfirmationDialog
      open={open}
      title="Delete this account?"
      confirmLabel="Delete"
      destructive
      pending={pending}
      onCancel={() => setOpen(false)}
      onConfirm={confirm}
    >
      {/* An owner may hold one account per currency: the currency tells which one goes. */}
      {account && `The account ${accountLabel(account)} and its history will be permanently deleted.`}
    </ConfirmationDialog>
  );

  // Stable, so a grid that builds its columns with it does not rebuild them on every render.
  const askToDelete = useCallback(
    (chosen: AccountSummary) => {
      // Refused before the confirmation rather than after it: the rules would refuse anyway.
      if (!canClose(chosen)) {
        showSnackbar(NOT_EMPTY, "warning");
        return;
      }
      setAccount(chosen);
      setOpen(true);
    },
    [showSnackbar],
  );

  return { askToDelete, confirmation };
}
