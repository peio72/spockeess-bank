import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/providers/Providers";

const roboto = Roboto({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-roboto",
});

export const metadata: Metadata = {
  title: { default: "Spockeess Bank", template: "%s | Spockeess Bank" },
  description: "A bank account management demo: accounts, transfers and currency conversion.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script below sets the colour scheme on <html> before React starts: the server cannot know it.
    <html lang="en" className={roboto.variable} suppressHydrationWarning>
      <body>
        <InitColorSchemeScript attribute="data" defaultMode="system" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
