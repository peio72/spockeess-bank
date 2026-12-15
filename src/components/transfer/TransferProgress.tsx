import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { lazy, Suspense } from "react";

const loadRocket = () => import("./RocketAnimation");
const RocketAnimation = lazy(loadRocket);

/** Fetches the animation ahead of time, so the overlay does not open on an empty frame while it loads. */
export const preloadTransferProgress = () => void loadRocket();

/**
 * Full-screen overlay shown while a transfer is being processed. A modal: neither the keyboard nor the
 * pointer reaches the page under it, and with no `onClose`, nothing closes it: a transfer cannot be called back.
 */
export function TransferProgress({ open }: { open: boolean }) {
  return (
    <Modal open={open} sx={(theme) => ({ zIndex: theme.zIndex.drawer + 2 })}>
      {/* Mounted only while open: the animation restarts each time and never runs hidden. */}
      <Box sx={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", outline: "none" }}>
        <Paper
          elevation={8}
          sx={{
            // Square on a desktop; on a phone it keeps a margin on both sides.
            width: "min(400px, calc(100vw - 32px))",
            height: 400,
            p: 4,
            borderRadius: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Suspense fallback={<Box sx={{ height: 280 }} />}>
            <RocketAnimation />
          </Suspense>
          <Typography variant="h5" component="p" role="status">
            Transferring funds…
          </Typography>
        </Paper>
      </Box>
    </Modal>
  );
}
