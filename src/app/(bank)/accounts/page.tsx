import type { Metadata } from "next";
import { AccountsGrid } from "@/components/accounts/AccountsGrid";
import { withoutHistory } from "@/domain/account";
import { PAGE_TITLES } from "@/routes";
import { getAccounts } from "@/server/bankApi";

export const metadata: Metadata = { title: PAGE_TITLES["/accounts"] };

export default async function Page() {
  return <AccountsGrid accounts={(await getAccounts()).map(withoutHistory)} />;
}
