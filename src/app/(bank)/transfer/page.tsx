import type { Metadata } from "next";
import { TransferForm } from "@/components/transfer/TransferForm";
import { withoutHistory } from "@/domain/account";
import { PAGE_TITLES } from "@/routes";
import { getAccounts } from "@/server/bankApi";

export const metadata: Metadata = { title: PAGE_TITLES["/transfer"] };

export default async function Page({ searchParams }: PageProps<"/transfer">) {
  // "Transfer to account" opens the form with the destination filled in.
  const { to } = await searchParams;
  const accounts = (await getAccounts()).map(withoutHistory);
  const toId = typeof to === "string" ? to : undefined;
  // Next keeps the form of a page it leaves: another destination is another form, not the last one.
  return <TransferForm key={toId} accounts={accounts} toId={toId} />;
}
