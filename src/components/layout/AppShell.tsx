"use client";

import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Toolbar from "@mui/material/Toolbar";
import { type ReactNode, useState } from "react";
import { FOOTER_HEIGHT, type MenuChoice } from "./dimensions";
import { Footer } from "./Footer";
import { NavDrawer } from "./NavDrawer";
import { TopBar } from "./TopBar";

/**
 * Frame around every page of the bank: navigation drawer, app bar, content card
 * and a footer that stays on screen. The card starts on the same line as the trail in the app bar.
 */
interface AppShellProps {
  children: ReactNode;
  /** For the copyright in the footer. */
  year: number;
}

export function AppShell({ children, year }: AppShellProps) {
  // The width of the screen picks the layout in CSS, as the server cannot know it: the first paint is the right one.
  const [menu, setMenu] = useState<MenuChoice>(null);
  // On a phone the drawer has no room to stay beside the page: it opens over it instead.
  const [overlayOpen, setOverlayOpen] = useState(false);

  return (
    <Box sx={{ display: "flex" }}>
      <TopBar menu={menu} onOpenMenu={() => setOverlayOpen(true)} />
      <NavDrawer open={menu} onOpen={() => setMenu(true)} onClose={() => setMenu(false)} />
      <NavDrawer overlay open={overlayOpen} onOpen={() => setOverlayOpen(true)} onClose={() => setOverlayOpen(false)} />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          p: { xs: 1, sm: 3 },
          pb: { xs: `${FOOTER_HEIGHT + 8}px`, sm: `${FOOTER_HEIGHT + 24}px` },
        }}
      >
        {/* Spacer of the height of the fixed app bar. */}
        <Toolbar />
        {/* A hairline, not a shadow: surfaces are told apart by their colour and their edge. */}
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 4 } }}>
          {children}
        </Paper>
      </Box>
      <Footer year={year} />
    </Box>
  );
}
