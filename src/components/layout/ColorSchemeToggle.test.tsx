import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { theme } from "@/theme";
import { ColorSchemeToggle } from "./ColorSchemeToggle";

const renderToggle = (defaultMode: "light" | "dark") =>
  render(
    <ThemeProvider theme={theme} defaultMode={defaultMode}>
      <ColorSchemeToggle />
    </ThemeProvider>,
  );

describe("ColorSchemeToggle", () => {
  it("offers the other scheme, applies it to the document, and offers the way back", async () => {
    const user = userEvent.setup();
    renderToggle("dark");

    await user.click(await screen.findByRole("button", { name: "Switch to the light theme" }));

    expect(document.documentElement).toHaveAttribute("data-light");
    expect(await screen.findByRole("button", { name: "Switch to the dark theme" })).toBeInTheDocument();
  });

  it("is absent where the scheme cannot be known, outside a theme with colour schemes", () => {
    render(<ColorSchemeToggle />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
