import { vi } from "vitest";

/** Shared fake of `next/navigation`, installed for every unit test by `setup.ts`. */
export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

let pathname = "/";

export function setPathname(path: string) {
  pathname = path;
}

export function resetNavigation() {
  pathname = "/";
}

export const navigationModule = {
  useRouter: () => router,
  usePathname: () => pathname,
};
