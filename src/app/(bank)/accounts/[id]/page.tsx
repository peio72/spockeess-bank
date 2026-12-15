import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountDetails } from "@/components/accounts/AccountDetails";
import { PAGE_TITLES } from "@/routes";
import { getAccount } from "@/server/bankApi";

export const metadata: Metadata = { title: PAGE_TITLES["/accounts/[id]"] };

export default async function Page({ params }: PageProps<"/accounts/[id]">) {
  const account = await getAccount((await params).id);
  if (!account) notFound();
  return <AccountDetails account={account} />;
}
