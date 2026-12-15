import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/LinkButton";
import { ROUTES } from "@/routes";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
      }}
    >
      <Typography variant="h4" component="h1">
        Page not found
      </Typography>
      <LinkButton href={ROUTES.accounts} variant="contained">
        Back to the accounts
      </LinkButton>
    </Box>
  );
}
