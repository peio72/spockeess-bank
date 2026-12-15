import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers";

// Account 5 has a transaction history, in both directions; the last two pages are the two "not found".
const PAGES = [
  "/",
  "/dashboard",
  "/accounts",
  "/accounts/new",
  "/accounts/1/edit",
  "/accounts/5",
  "/transfer?to=2",
  "/nope",
  "/accounts/999",
];

// Each scheme has its own colours, so its own contrasts to check.
for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in the ${colorScheme} scheme`, () => {
    test.use({ colorScheme });

    for (const path of PAGES) {
      test(`${path} has no detectable accessibility violation`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.getByRole("status", { name: "Loading the page" })).toHaveCount(0);

        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();

        expect(
          results.violations.map(({ id, help, nodes }) => ({ id, help, targets: nodes.map((node) => node.target) })),
        ).toEqual([]);
      });
    }
  });
}
