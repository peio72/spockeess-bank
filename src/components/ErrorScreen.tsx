"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";

interface ErrorScreenProps {
  error: unknown;
  /** Fetches the page again and renders it. */
  retry: () => void;
}

/**
 * Shown in place of a page that failed to render: most likely the bank's API did not answer,
 * so trying again once it is back is the way out.
 */
export function ErrorScreen({ error, retry }: ErrorScreenProps) {
  useEffect(() => {
    // Where an error reporting service would be called.
    console.error(error);
  }, [error]);

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        p: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        textAlign: "center",
      }}
    >
      <Typography variant="h4" component="h1">
        Something went wrong
      </Typography>
      <Typography sx={{ color: "text.secondary" }}>The page could not be loaded. Try again in a moment.</Typography>
      <Button variant="contained" onClick={retry}>
        Try again
      </Button>
    </Box>
  );
}
