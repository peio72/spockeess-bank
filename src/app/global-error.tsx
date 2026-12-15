"use client";

import { ErrorScreen } from "@/components/ErrorScreen";

// Replaces the root layout when it is the one that failed, so it relies on nothing the layout sets up:
// no app providers, which may be what failed, and MUI's default theme.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong | Spockeess Bank</title>
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
