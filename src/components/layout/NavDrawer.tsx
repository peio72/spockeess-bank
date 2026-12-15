import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DashboardIcon from "@mui/icons-material/Dashboard";
import GroupIcon from "@mui/icons-material/Group";
import LogoutIcon from "@mui/icons-material/Logout";
import MoveDownIcon from "@mui/icons-material/MoveDown";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { ROUTES, routeOf } from "@/routes";
import { BrandLink } from "./BrandLink";
import { byMenuState, DRAWER_WIDTH, type MenuChoice, RAIL_WIDTH } from "./dimensions";

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  /** Draws a separator above the item. */
  separated?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: ROUTES.dashboard, icon: <DashboardIcon /> },
  { label: "Accounts", href: ROUTES.accounts, icon: <GroupIcon /> },
  { label: "Create account", href: ROUTES.newAccount, icon: <PersonAddIcon /> },
  { label: "Transfer funds", href: ROUTES.transfer, icon: <MoveDownIcon /> },
  { label: "Log out", href: ROUTES.home, icon: <LogoutIcon />, separated: true },
];

interface NavDrawerProps {
  /** Beside the page: expanded, a rail of icons, or null to follow the width of the screen. As an overlay: open or not. */
  open: MenuChoice;
  /** Opens over the page and closes after a choice, for screens too narrow to keep it beside the page. */
  overlay?: boolean;
  onOpen: () => void;
  onClose: () => void;
}

/**
 * Beside the page, a permanent drawer, hidden on a phone: a strip of icons when collapsed, icons
 * and labels when expanded. As an overlay, for a phone, a modal drawer that is either open or absent.
 * The logo of the bank heads it in both cases.
 */
export function NavDrawer({ open, overlay = false, onOpen, onClose }: NavDrawerProps) {
  // As an overlay the menu always has room for its labels.
  const labelled: MenuChoice = overlay || open;
  const onChoose = overlay ? onClose : undefined;

  return (
    <Drawer
      variant={overlay ? "temporary" : "permanent"}
      open={open === true}
      onClose={onClose}
      sx={(theme) => {
        if (overlay) {
          // Above the footer, which sits above a permanent drawer.
          return { zIndex: theme.zIndex.modal, "& .MuiDrawer-paper": { width: DRAWER_WIDTH } };
        }
        const width = byMenuState(open, `${DRAWER_WIDTH}px`, `${RAIL_WIDTH}px`);
        const transition = theme.transitions.create("width", {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.enteringScreen,
        });
        return {
          display: { xs: "none", sm: "block" },
          width,
          flexShrink: 0,
          whiteSpace: "nowrap",
          transition,
          "& .MuiDrawer-paper": { width, transition, overflowX: "hidden" },
        };
      }}
    >
      <Toolbar disableGutters sx={{ px: 1 }}>
        <BrandLink named={labelled} />
      </Toolbar>
      <Divider />
      <Toolbar
        disableGutters
        variant="dense"
        sx={{ px: 1.5, justifyContent: byMenuState(labelled, "flex-end", "center") }}
      >
        {/* Until the user chooses, both buttons are there and the width of the screen shows the one that applies. */}
        {labelled !== false && (
          <IconButton
            aria-label={overlay ? "Close the menu" : "Collapse the menu"}
            onClick={onClose}
            sx={{ display: byMenuState(labelled, "inline-flex", "none") }}
          >
            <ChevronLeftIcon />
          </IconButton>
        )}
        {labelled !== true && (
          <IconButton
            aria-label="Expand the menu"
            onClick={onOpen}
            sx={{ display: byMenuState(labelled, "none", "inline-flex") }}
          >
            <ChevronRightIcon />
          </IconButton>
        )}
      </Toolbar>
      <nav aria-label="Main">
        {/* The current page comes from the URL, which an account page only knows at request time: until then, none is marked. */}
        <Suspense fallback={<NavList pathname={null} labelled={labelled} onChoose={onChoose} />}>
          <CurrentNavList labelled={labelled} onChoose={onChoose} />
        </Suspense>
      </nav>
    </Drawer>
  );
}

interface NavListProps {
  /** The current URL, or null while it is not known. */
  pathname: string | null;
  labelled: MenuChoice;
  onChoose?: () => void;
}

function NavList({ pathname, labelled, onChoose }: NavListProps) {
  // The pages of one account (details, edit) belong to the accounts section.
  const inAccount = pathname !== null && (routeOf(pathname)?.startsWith("/accounts/[id]") ?? false);
  const isActive = (href: string) => href === pathname || (href === ROUTES.accounts && inAccount);

  return (
    // No gap above the first entry: the toggle above sits midway between the divider and it.
    <List sx={{ pt: 0 }}>
      {NAV_ITEMS.map(({ label, href, icon, separated }) => (
        <ListItem key={href} disablePadding sx={{ display: "block" }}>
          {separated && <Divider sx={{ my: 1 }} />}
          <ListItemButton
            component={Link}
            href={href}
            selected={isActive(href)}
            aria-current={href === pathname ? "page" : undefined}
            onClick={onChoose}
            // Collapsed, the drawer shows icons only: the label comes as a tooltip.
            title={labelled === true ? undefined : label}
            sx={{ minHeight: 48, px: 2.5 }}
          >
            <ListItemIcon sx={{ minWidth: 0, mr: 3, justifyContent: "center" }}>{icon}</ListItemIcon>
            <ListItemText primary={label} sx={{ opacity: byMenuState(labelled, 1, 0) }} />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );
}

function CurrentNavList(props: Omit<NavListProps, "pathname">) {
  return <NavList pathname={usePathname()} {...props} />;
}
