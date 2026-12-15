import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import IconButton from "@mui/material/IconButton";
import { useColorScheme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";

/**
 * Switches between the light and the dark scheme. Until a choice is made the
 * scheme follows the system; the choice is then remembered by the theme provider.
 */
export function ColorSchemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();
  // Unknown in the server HTML: the scheme is only read in the browser.
  if (!mode) return null;
  const next = (mode === "system" ? systemMode : mode) === "dark" ? "light" : "dark";
  const label = `Switch to the ${next} theme`;

  return (
    <Tooltip title={label}>
      <IconButton color="inherit" aria-label={label} onClick={() => setMode(next)}>
        {next === "dark" ? <DarkModeIcon /> : <LightModeIcon />}
      </IconButton>
    </Tooltip>
  );
}
