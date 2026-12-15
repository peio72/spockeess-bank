import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { SnackbarProvider } from "@/providers/SnackbarProvider";

/** Renders with the providers the pages get from the root layout, kept on a rerender. */
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: SnackbarProvider });
}
