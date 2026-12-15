import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { resetNavigation } from "./nextNavigation";

vi.mock("next/navigation", async () => (await import("./nextNavigation")).navigationModule);
// Refuses to load outside a React server environment, which tests are not: their server code runs as plain functions.
vi.mock("server-only", () => ({}));
// What a Server Action asks of the router once it has changed the data: nothing to do outside Next.js.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

afterEach(() => {
  cleanup();
  // The colour scheme is saved there.
  localStorage.clear();
  resetNavigation();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
