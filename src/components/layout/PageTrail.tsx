import Breadcrumbs from "@mui/material/Breadcrumbs";
import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGE_TITLES, ROUTES, routeOf } from "@/routes";

/** Where the page sits in the bank: the accounts section, then the page itself when it is inside it. */
export function PageTrail() {
  const route = routeOf(usePathname());
  if (!route) return null;
  const inAccounts = route !== ROUTES.accounts && route.startsWith(`${ROUTES.accounts}/`);

  return (
    <Breadcrumbs aria-label="Breadcrumb">
      {inAccounts && (
        <MuiLink component={Link} href={ROUTES.accounts} underline="hover" color="inherit">
          {PAGE_TITLES[ROUTES.accounts]}
        </MuiLink>
      )}
      <Typography aria-current="page" sx={{ color: "text.primary" }}>
        {PAGE_TITLES[route]}
      </Typography>
    </Breadcrumbs>
  );
}
