import { test as base, expect, type Locator, type Page } from "@playwright/test";

/** The mock API the app under test talks to. */
export const API_URL = "http://127.0.0.1:4217";

/** Every test starts from the demo data: the bank is put back to it before the test opens a page. */
export const test = base.extend<{ demoData: undefined }>({
  demoData: [
    async ({ request }, use) => {
      const response = await request.post(`${API_URL}/reset`);
      expect(response.status()).toBe(204);
      await use(undefined);
    },
    { auto: true },
  ],
});

export { expect };

export const JOHN = { id: "1", ownerId: "583920475", label: "John Doe · 583920475 · USD" };
export const JANE = { id: "2", ownerId: "194752680", label: "Jane Doe · 194752680 · EUR" };

/** Opens the accounts page. */
export async function openAccounts(page: Page) {
  await page.goto("/accounts");
  await expect(page.getByRole("grid", { name: "Accounts" })).toBeVisible();
}

/** Filters the grid with the quick search and returns the row of the account. */
export async function findAccount(page: Page, ownerId: string): Promise<Locator> {
  await page.getByRole("searchbox", { name: "Search accounts" }).fill(ownerId);
  const row = page.getByRole("row").filter({ hasText: ownerId });
  await expect(row).toBeVisible();
  return row;
}

export async function chooseAccount(page: Page, field: "From account" | "To account", label: string) {
  const combobox = page.getByRole("combobox", { name: field });
  await combobox.fill(label);
  await page.getByRole("option", { name: label }).click();
  await expect(combobox).toHaveValue(label);
}

/** The value shown next to a label on the account details page. */
export function detail(page: Page, label: string): Locator {
  return page.locator("dt", { hasText: label }).locator("xpath=following-sibling::dd");
}

/** A message shown to the user: a snackbar or an inline alert. Next.js also has an alert of its own, to announce routes. */
export function notification(page: Page, text: string): Locator {
  return page.getByRole("alert").filter({ hasText: text });
}
