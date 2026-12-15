export const DRAWER_WIDTH = 240;
/** Width of the drawer collapsed to a strip of icons. */
export const RAIL_WIDTH = 65;
export const FOOTER_HEIGHT = 64;

/**
 * Whether the menu beside the page shows its labels: true or false once the user chose, null until then.
 * Until then the width of the screen decides, in CSS, so the page is right from its first paint,
 * before any script runs: expanded on a wide screen, a rail of icons below.
 */
export type MenuChoice = boolean | null;

/** A style value for each width of screen: `expanded` where the menu shows its labels, `rail` where it does not. */
export function byMenuState<T>(choice: MenuChoice, expanded: T, rail: T): { xs: T; lg: T } {
  return { xs: choice === true ? expanded : rail, lg: choice === false ? rail : expanded };
}
