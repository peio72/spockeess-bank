import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountForm } from "@/components/accounts/AccountForm";
import { withoutHistory } from "@/domain/account";
import { PAGE_TITLES } from "@/routes";
import { getAccounts } from "@/server/bankApi";

export const metadata: Metadata = { title: PAGE_TITLES["/accounts/[id]/edit"] };

export default async function Page({ params }: PageProps<"/accounts/[id]/edit">) {
  const { id } = await params;
  // All of them, and not this one only: "Generate" proposes an owner ID that none of them has.
  const accounts = await getAccounts();
  const account = accounts.find((candidate) => candidate.id === id);
  if (!account) notFound();
  // Next keeps the form of a page it leaves: an account changed since then gets a new form, with its new values.
  const ownerIds = accounts.map((candidate) => candidate.ownerId);
  return <AccountForm key={account.updatedAt ?? "seed"} account={withoutHistory(account)} ownerIds={ownerIds} />;
}
