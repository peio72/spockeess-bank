import type { Theme } from "@mui/material/styles";

/**
 * Draws a logo file, whose artwork is pale on a transparent ground. On a light scheme its shape alone is drawn,
 * in the primary colour, through it as a mask; on a dark one it shows in its own colours.
 */
export const logoSx = (src: string, size: number) => (theme: Theme) => {
  const image = `url("${src}")`;
  return {
    display: "block",
    flexShrink: 0,
    width: size,
    height: size,
    bgcolor: "primary.main",
    maskImage: image,
    maskSize: "contain",
    maskPosition: "center",
    maskRepeat: "no-repeat",
    ...theme.applyStyles("dark", {
      bgcolor: "transparent",
      maskImage: "none",
      backgroundImage: image,
      backgroundSize: "contain",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    }),
  };
};
