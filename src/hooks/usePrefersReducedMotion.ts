import useMediaQuery from "@mui/material/useMediaQuery";

/** True when the user asked their system to minimise animations: decorative ones are then skipped. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
