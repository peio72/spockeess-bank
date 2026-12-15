"use client";

import { Fragment, type ReactNode, useLayoutEffect, useState } from "react";

/**
 * Next keeps a page it leaves, hidden in an `<Activity>`, and shows it again as it was. A form left is a form
 * abandoned: each time the page is hidden, what this wraps is drawn anew, so the return finds it fresh, with
 * the data of the moment rather than a half-typed draft, a stale review or old errors.
 */
export function FreshOnReturn({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  // The cleanup of a layout effect runs when the page is hidden.
  useLayoutEffect(() => () => setVisit((count) => count + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
