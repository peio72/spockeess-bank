"use client";

import DeleteIcon from "@mui/icons-material/Delete";
import Button from "@mui/material/Button";
import { useRouter } from "next/navigation";
import type { AccountSummary } from "@/domain/account";
import { ROUTES } from "@/routes";
import { useDeleteAccount } from "./useDeleteAccount";

/** Deletes the account of the page, once confirmed, then goes back to the list: the page has nothing left to show. */
export function DeleteAccountButton({ account }: { account: AccountSummary }) {
  const router = useRouter();
  const { askToDelete, confirmation } = useDeleteAccount(() => router.replace(ROUTES.accounts));

  return (
    <>
      <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => askToDelete(account)}>
        Delete
      </Button>
      {confirmation}
    </>
  );
}
