import MenuIcon from "@mui/icons-material/Menu";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import { Suspense } from "react";
import { BrandLink } from "./BrandLink";
import { ColorSchemeToggle } from "./ColorSchemeToggle";
import { byMenuState, DRAWER_WIDTH, type MenuChoice, RAIL_WIDTH } from "./dimensions";
import { PageTrail } from "./PageTrail";

interface TopBarProps {
  /** The state of the menu beside the page: the bar starts where it ends. */
  menu: MenuChoice;
  /** Opens the menu over the page, on a phone, where there is none beside it. */
  onOpenMenu: () => void;
}

/**
 * Sits beside the drawer and follows its width. Says where the page is or, on a phone, where
 * no drawer is beside the page, names the bank and carries the button that opens the menu.
 */
export function TopBar({ menu, onOpenMenu }: TopBarProps) {
  const { xs: narrow, lg: wide } = byMenuState(menu, DRAWER_WIDTH, RAIL_WIDTH);
  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={(theme) => ({
        ml: { xs: 0, sm: `${narrow}px`, lg: `${wide}px` },
        width: { xs: "100%", sm: `calc(100% - ${narrow}px)`, lg: `calc(100% - ${wide}px)` },
        borderBottom: 1,
        borderColor: "divider",
        transition: theme.transitions.create(["width", "margin"], {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.enteringScreen,
        }),
      })}
    >
      <Toolbar>
        <Box sx={{ display: { xs: "flex", sm: "none" }, alignItems: "center" }}>
          <IconButton color="inherit" aria-label="Open the menu" onClick={onOpenMenu} edge="start" sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>
          <BrandLink />
        </Box>
        <Box sx={{ display: { xs: "none", sm: "flex" } }}>
          {/* The trail reads the URL, which an account page only knows at request time: the shell renders without it. */}
          <Suspense>
            <PageTrail />
          </Suspense>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <ColorSchemeToggle />
      </Toolbar>
    </AppBar>
  );
}
