/** Every URL of the app, in one place. */
export const ROUTES = {
  home: "/",
  dashboard: "/dashboard",
  accounts: "/accounts",
  newAccount: "/accounts/new",
  viewAccount: (id: string) => `/accounts/${encodeURIComponent(id)}`,
  editAccount: (id: string) => `/accounts/${encodeURIComponent(id)}/edit`,
  transfer: "/transfer",
  transferTo: (id: string) => `/transfer?to=${encodeURIComponent(id)}`,
} as const;

/**
 * Title of each page, by its route as written in the app folder, for the browser tab (metadata)
 * and the trail in the app bar. The heading shown on a page is in its content.
 */
export const PAGE_TITLES = {
  "/dashboard": "Dashboard",
  "/accounts": "Accounts",
  "/accounts/new": "Create account",
  "/accounts/[id]": "Account details",
  "/accounts/[id]/edit": "Edit account",
  "/transfer": "Transfer funds",
} as const;

export type PageRoute = keyof typeof PAGE_TITLES;

const isPageRoute = (route: string): route is PageRoute => Object.hasOwn(PAGE_TITLES, route);

/** The route a URL belongs to: "/accounts/42/edit" is "/accounts/[id]/edit". Undefined for a URL of no page. */
export function routeOf(pathname: string): PageRoute | undefined {
  // Any segment after /accounts/ is an account id, except "new", which is a page of its own.
  const route = pathname.replace(/^\/accounts\/(?!new(\/|$))[^/]+/, "/accounts/[id]");
  return isPageRoute(route) ? route : undefined;
}
