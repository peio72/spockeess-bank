"use client";

import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { ColorSchemeToggle } from "@/components/layout/ColorSchemeToggle";
import { logoSx } from "@/components/ui/logoSx";
import { useFreshImage } from "@/hooks/useFreshImage";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ROUTES } from "@/routes";

const LOGO = "/logo.webp";
const LOGO_ANIMATED = "/logo-animated.webp";

/** How long the logo animation plays before entering the bank. */
export const ENTER_ANIMATION_MS = 1500;

/** Mock login page: there is no authentication, "Open the bank" plays the logo animation and opens the bank. */
export function SplashScreen() {
  const router = useRouter();
  const [entering, setEntering] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const animated = useFreshImage(LOGO_ANIMATED);

  useEffect(() => {
    if (!entering) return;
    // The animation is decoration: without it there is nothing to wait for.
    const timer = setTimeout(() => router.push(ROUTES.dashboard), reducedMotion ? 0 : ENTER_ANIMATION_MS);
    return () => clearTimeout(timer);
  }, [entering, reducedMotion, router]);

  // Next keeps the page once left, hidden: back on it ("Log out" leads here), it waits for a new click.
  useLayoutEffect(() => () => setEntering(false), []);

  return (
    <Box
      component="main"
      sx={{ minHeight: "100vh", p: 2, display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      {/* The same switch as in the app, at the same place. */}
      <Box sx={{ position: "absolute", top: 12, right: 16 }}>
        <ColorSchemeToggle />
      </Box>
      {/* It stands in for a sign-in: one panel, drawn like the cards of the app it opens. */}
      <Paper
        variant="outlined"
        sx={{
          width: "100%",
          maxWidth: 440,
          px: { xs: 3, sm: 6 },
          py: 6,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <Box component="span" sx={logoSx(entering && !reducedMotion ? animated : LOGO, 200)} />
        <Typography variant="h4" component="h1" sx={{ mt: 3, fontWeight: 700 }}>
          Spockeess Bank
        </Typography>
        <Typography sx={{ color: "text.secondary", mt: 1.5, mb: 5 }}>
          Account management demo. No sign-in: every visitor manages the same accounts.
        </Typography>
        <Button
          variant="contained"
          size="large"
          fullWidth
          endIcon={<RocketLaunchIcon />}
          onClick={() => setEntering(true)}
          loading={entering}
          loadingPosition="end"
        >
          Open the bank
        </Button>
      </Paper>
    </Box>
  );
}
