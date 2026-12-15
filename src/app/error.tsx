"use client";

import { ErrorScreen } from "@/components/ErrorScreen";

// An error boundary is a client component. It catches what the pages and the bank's layout throw:
// `retry` fetches the page again, which is what helps when the API was down.
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
