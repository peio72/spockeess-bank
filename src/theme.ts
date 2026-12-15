import { createTheme } from "@mui/material/styles";

declare module "@mui/material/styles" {
  interface TypeBackground {
    /** The frame around the page: app bar, drawer and footer. */
    chrome: string;
  }
}

/**
 * A mission-control look in two schemes. Dark: the slate surfaces and pale blue of
 * an operations console. Light: a warm grey ground, white cards and a deep navy
 * for actions. Both share a lime accent, and a signal green and red for money in
 * and out. Colours are CSS variables, so the scheme is switched by an attribute
 * on `<html>` without rendering again; every pair of text and surface meets WCAG AA in both.
 */
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "data" },
  colorSchemes: {
    dark: {
      palette: {
        // Text on a coloured surface (buttons, alerts) is picked to meet WCAG AA, not Material's default 3:1.
        contrastThreshold: 4.5,
        primary: { main: "#a5c8f5" },
        secondary: { main: "#95c11f" },
        info: { main: "#a5c8f5" },
        success: { main: "#90e98f" },
        error: { main: "#ffa39b" },
        background: { default: "#2b3346", paper: "#36425a", chrome: "#323e54" },
        // Secondary text stays as far from the primary as in the light scheme, and above 4.5:1 on paper.
        text: { primary: "#eef2f7", secondary: "#aab4c4" },
        // Material darkens an alert to near black here; a tint of each colour on paper keeps it a slate surface.
        Alert: {
          infoStandardBg: "#475671",
          errorStandardBg: "#5a4a58",
          warningStandardBg: "#56504a",
          successStandardBg: "#445b62",
        },
      },
    },
    light: {
      palette: {
        contrastThreshold: 4.5,
        primary: { main: "#0c354e" },
        secondary: { main: "#56730f" },
        info: { main: "#0c354e" },
        success: { main: "#1b7a32" },
        error: { main: "#c62828" },
        background: { default: "#eceae8", paper: "#ffffff", chrome: "#e3e1df" },
        text: { primary: "#2d2d2d", secondary: "#55514d" },
      },
    },
  },
  typography: {
    // The font itself is loaded by next/font in the root layout.
    fontFamily: "var(--font-roboto), Arial, sans-serif",
    // The page title: the loudest text of a page, above the h6 of its sections.
    h5: { fontWeight: 500 },
    // The small capital label above a value, as on an instrument panel.
    overline: { fontWeight: 500, letterSpacing: "0.08em", lineHeight: 1.6 },
    button: { fontWeight: 500, letterSpacing: "0.06em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // A field focused by the keyboard or by a validation error scrolls clear of the fixed app bar and footer.
        html: { scrollPaddingTop: 88, scrollPaddingBottom: 88 },
        // Digits of equal width: amounts line up down a column and do not shift when they change.
        body: { fontVariantNumeric: "tabular-nums" },
      },
    },
    // Surfaces are told apart by their own colour, not by the lightening overlay of Material's dark mode.
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    // Flat like the surfaces: a button is told apart by its fill, and a raised one would be the only shadow on the page.
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiAppBar: {
      styleOverrides: {
        root: ({ theme: { vars } }) => ({
          backgroundColor: vars.palette.background.chrome,
          color: vars.palette.text.primary,
        }),
      },
    },
    MuiDrawer: {
      styleOverrides: { paper: ({ theme: { vars } }) => ({ backgroundColor: vars.palette.background.chrome }) },
    },
    // The hint under a disabled field says why it is disabled: it stays as readable as any other hint.
    MuiFormHelperText: {
      styleOverrides: {
        root: ({ theme: { vars } }) => ({ "&.Mui-disabled": { color: vars.palette.text.secondary } }),
      },
    },
  },
});
