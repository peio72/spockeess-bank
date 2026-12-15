import { cacheLife } from "next/cache";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

/** Read on the server and kept with the frame of the pages: it is worked out again within the hour after it changes. */
async function currentYear() {
  "use cache";
  cacheLife("hours");
  return new Date().getFullYear();
}

export default async function BankLayout({ children }: { children: ReactNode }) {
  return <AppShell year={await currentYear()}>{children}</AppShell>;
}
