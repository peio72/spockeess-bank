import type { Page } from "@playwright/test";
import { expect, notification, openAccounts, test } from "./helpers";

test("the splash screen plays its animation, then opens the bank", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Spockeess Bank");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Spockeess Bank");

  await page.getByRole("button", { name: "Open the bank" }).click();

  await expect(page).toHaveURL("/dashboard", { timeout: 10_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
});

test("the menu navigates between the pages and names each one", async ({ page }) => {
  await openAccounts(page);
  const menu = page.getByRole("navigation", { name: "Main" });

  await menu.getByRole("link", { name: "Create account" }).click();
  await expect(page).toHaveURL("/accounts/new");
  await expect(page).toHaveTitle("Create account | Spockeess Bank");
  await expect(page.getByRole("heading", { level: 1, name: "Create account" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Create account" })).toHaveAttribute("aria-current", "page");

  await menu.getByRole("link", { name: "Transfer funds" }).click();
  await expect(page).toHaveURL("/transfer");
  await expect(page).toHaveTitle("Transfer funds | Spockeess Bank");
  await expect(page.getByRole("heading", { level: 1, name: "Transfer funds" })).toBeVisible();

  await menu.getByRole("link", { name: "Accounts" }).click();
  await expect(page).toHaveURL("/accounts");
  await expect(page).toHaveTitle("Accounts | Spockeess Bank");

  await menu.getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(page).toHaveTitle("Dashboard | Spockeess Bank");

  await menu.getByRole("link", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
});

test("the menu starts expanded on a wide screen, then collapses and expands", async ({ page }) => {
  await openAccounts(page);
  const menu = page.getByRole("navigation", { name: "Main" });
  const width = async () => (await menu.boundingBox())?.width ?? 0;
  // The rail of icons is under 100 pixels wide; the expanded menu, with its labels, is over 200.
  await expect.poll(width).toBeGreaterThan(200);

  await page.getByRole("button", { name: "Collapse the menu" }).click();
  await expect.poll(width).toBeLessThan(100);

  await page.getByRole("button", { name: "Expand the menu" }).click();
  await expect.poll(width).toBeGreaterThan(200);
});

test("the page fills the width the menu leaves, however wide the screen", async ({ page }) => {
  await page.setViewportSize({ width: 2200, height: 900 });
  await openAccounts(page);
  await page.getByRole("button", { name: "Collapse the menu" }).click();
  const main = page.getByRole("main");
  // The card stops at the padding of the page, with no empty band beside it.
  const gap = async () => {
    const [outer, inner] = await Promise.all([
      main.boundingBox(),
      main.locator(".MuiPaper-root").first().boundingBox(),
    ]);
    return (outer?.x ?? 0) + (outer?.width ?? 0) - ((inner?.x ?? 0) + (inner?.width ?? 0));
  };
  await expect.poll(gap).toBeLessThan(30);
});

test.describe("before any script runs", () => {
  // The server cannot know the width of the screen: the stylesheet lays the page out from its first paint.
  test.use({ javaScriptEnabled: false });

  test("the menu is expanded on a wide screen and a rail on a narrower one", async ({ page }) => {
    const width = async () => (await page.getByRole("navigation", { name: "Main" }).boundingBox())?.width ?? 0;
    await page.goto("/accounts");
    expect(await width()).toBeGreaterThan(200);

    // The menu animates its width: the measure settles once the transition is over.
    await page.setViewportSize({ width: 1000, height: 800 });
    await expect.poll(width).toBeLessThan(100);
  });
});

test("the app bar says where the page is and leads back to the accounts", async ({ page }) => {
  await page.goto("/accounts/new");
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.getByText("Create account")).toHaveAttribute("aria-current", "page");

  await trail.getByRole("link", { name: "Accounts" }).click();

  await expect(page).toHaveURL("/accounts");
  await expect(trail.getByRole("link")).toHaveCount(0);
});

test.describe("the colour scheme", () => {
  const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  test.describe("on a system set to dark", () => {
    test.use({ colorScheme: "dark" });

    test("follows the system, then the choice of the user, which survives a reload", async ({ page }) => {
      await openAccounts(page);
      const dark = await background(page);

      await page.getByRole("button", { name: "Switch to the light theme" }).click();
      await expect.poll(() => background(page)).not.toBe(dark);
      const light = await background(page);

      await page.reload();
      await expect(page.getByRole("button", { name: "Switch to the dark theme" })).toBeVisible();
      expect(await background(page)).toBe(light);
    });
  });

  test("is light on a system set to light", async ({ page }) => {
    await openAccounts(page);

    await expect(page.getByRole("button", { name: "Switch to the dark theme" })).toBeVisible();
  });
});

test("an unknown page offers a way back", async ({ page }) => {
  const response = await page.goto("/nowhere");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Back to the accounts" }).click();
  await expect(page).toHaveURL("/accounts");
});

for (const path of ["/accounts/unknown", "/accounts/unknown/edit"]) {
  test(`${path} says the account does not exist`, async ({ page }) => {
    await page.goto(path);

    await expect(notification(page, "This account does not exist")).toBeVisible();
    await page.getByRole("link", { name: "Back to the accounts", exact: true }).click();
    await expect(page).toHaveURL("/accounts");
  });
}

test.describe("on a phone", () => {
  // A small phone: what fits on it fits on the others.
  test.use({ viewport: { width: 360, height: 740 } });

  test("the menu opens over the page and closes once a page is chosen", async ({ page }) => {
    await openAccounts(page);
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu).toHaveCount(0);

    await page.getByRole("button", { name: "Open the menu" }).click();
    await menu.getByRole("link", { name: "Transfer funds" }).click();

    await expect(page).toHaveURL("/transfer");
    await expect(menu).toHaveCount(0);
  });

  test("the accounts and the dashboard fit the screen without scrolling sideways", async ({ page }) => {
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await openAccounts(page);
    expect(await fits()).toBe(true);

    // On a phone the latest transfers are a list, not a table squeezed to the width.
    await page.goto("/dashboard");
    await expect(page.getByRole("list", { name: "Recent transfers" }).getByRole("listitem")).toHaveCount(9);
    expect(await fits()).toBe(true);
  });

  test("the grid shows each owner ID, name and balance whole", async ({ page }) => {
    await openAccounts(page);
    const grid = page.getByRole("grid", { name: "Accounts" });
    await expect(grid.getByRole("row")).toHaveCount(11);
    // The phone's columns are fixed: there is no panel to choose them, and no column to hide.
    await expect(page.getByRole("button", { name: "Columns" })).toHaveCount(0);
    // The menu button of a header shows on hover.
    await grid.getByRole("columnheader", { name: "Account" }).hover();
    await grid.getByRole("button", { name: "Account column menu" }).click();
    await expect(page.getByRole("menuitem", { name: "Hide column" })).toHaveCount(0);
    await page.keyboard.press("Escape");

    // A cell or a header cut short hides part of what it says behind an ellipsis.
    const cut = await grid.evaluate((element) =>
      [...element.querySelectorAll(".MuiDataGrid-cellContent, .MuiDataGrid-cell, .MuiDataGrid-columnHeaderTitle")]
        .filter((cell) => cell.scrollWidth > cell.clientWidth)
        .map((cell) => cell.textContent),
    );
    expect(cut).toEqual([]);
  });
});
