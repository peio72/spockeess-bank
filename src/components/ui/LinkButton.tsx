"use client";

import Button, { type ButtonProps } from "@mui/material/Button";
import Link from "next/link";

type LinkButtonProps = Omit<ButtonProps<typeof Link>, "component">;

/**
 * A Material UI button that navigates with the Next.js router. A client
 * component, because a server component cannot hand the `Link` function to `Button`.
 */
export function LinkButton(props: LinkButtonProps) {
  return <Button component={Link} {...props} />;
}
