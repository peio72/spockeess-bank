import type { Metadata } from "next";
import { AccountForm } from "@/components/accounts/AccountForm";
import { PAGE_TITLES } from "@/routes";
import { getAccounts } from "@/server/bankApi";

export const metadata: Metadata = { title: PAGE_TITLES["/accounts/new"] };

export default async function Page() {
  // For "Generate", which proposes an owner ID that no account has: the IDs only, not the accounts and their history.
  const ownerIds = (await getAccounts()).map((account) => account.ownerId);
  return <AccountForm ownerIds={ownerIds} />;
}
