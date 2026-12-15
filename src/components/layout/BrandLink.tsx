import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { logoSx } from "@/components/ui/logoSx";
import { ROUTES } from "@/routes";
import { byMenuState, type MenuChoice } from "./dimensions";

/**
 * The logo of the bank, with its name when there is room for it. It leads to the dashboard.
 * `named` follows the menu it heads: null names it on a wide screen only.
 */
export function BrandLink({ named = true }: { named?: MenuChoice }) {
  return (
    <Link
      href={ROUTES.dashboard}
      aria-label="Spockeess Bank, dashboard"
      style={{ display: "flex", alignItems: "center", color: "inherit", textDecoration: "none" }}
    >
      <Box sx={logoSx("/logo-small.webp", 44)} />
      {named !== false && (
        <Typography variant="h6" component="span" noWrap sx={{ ml: 1.5, display: byMenuState(named, "block", "none") }}>
          Spockeess Bank
        </Typography>
      )}
    </Link>
  );
}
