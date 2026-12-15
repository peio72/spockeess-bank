import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { REPORTING_CURRENCY, summarize } from "@/domain/summary";
import { PAGE_TITLES } from "@/routes";
import { getAccounts } from "@/server/bankApi";

export const metadata: Metadata = { title: PAGE_TITLES["/dashboard"] };

export default async function Page() {
  // Worked out on the server: the browser receives a few figures, not every account and its history.
  return <Dashboard summary={summarize(await getAccounts(), REPORTING_CURRENCY)} />;
}
