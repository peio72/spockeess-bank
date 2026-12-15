import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { FOOTER_HEIGHT } from "./dimensions";

export function Footer({ year }: { year: number }) {
  return (
    <Box
      component="footer"
      sx={(theme) => ({
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: theme.zIndex.drawer + 1,
        height: FOOTER_HEIGHT,
        px: 4,
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        bgcolor: "background.chrome",
        borderTop: 1,
        borderColor: "divider",
      })}
    >
      <Typography variant="body1">
        Copyright &copy; {year} <strong>Spockeess Bank</strong>.
        {/* Dropped on a phone, where it would take a second line of a bar that is always on screen. */}
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
          {" "}
          All rights reserved.
        </Box>
      </Typography>
    </Box>
  );
}
