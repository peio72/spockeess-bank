"use client";

import Alert, { type AlertColor } from "@mui/material/Alert";
import Slide, { type SlideProps } from "@mui/material/Slide";
import Snackbar from "@mui/material/Snackbar";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

interface SnackbarContextValue {
  showSnackbar: (message: string, severity?: AlertColor) => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function useSnackbar(): SnackbarContextValue {
  const context = useContext(SnackbarContext);
  if (!context) throw new Error("useSnackbar must be used within a SnackbarProvider");
  return context;
}

function SlideUp(props: SlideProps) {
  return <Slide {...props} direction="up" />;
}

interface SnackbarState {
  open: boolean;
  message: string;
  severity: AlertColor;
}

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: "", severity: "info" });

  const showSnackbar = useCallback((message: string, severity: AlertColor = "info") => {
    setSnackbar({ open: true, message, severity });
  }, []);

  // Keeps the message while the snackbar slides out.
  const close = () => setSnackbar((current) => ({ ...current, open: false }));

  // A stable value: showing a snackbar does not re-render every consumer of the context.
  const value = useMemo(() => ({ showSnackbar }), [showSnackbar]);

  return (
    <SnackbarContext value={value}>
      {children}
      <Snackbar
        open={snackbar.open}
        // A confirmation goes by itself; a warning or an error stays until it is closed, however slowly it is read.
        autoHideDuration={snackbar.severity === "success" || snackbar.severity === "info" ? 3000 : null}
        // A click elsewhere on the page is no reading: only the close button or the timer closes it.
        onClose={(_, reason) => {
          if (reason !== "clickaway") close();
        }}
        slots={{ transition: SlideUp }}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        sx={{ mb: 8 }}
      >
        <Alert onClose={close} severity={snackbar.severity} variant="filled" elevation={6}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </SnackbarContext>
  );
}
