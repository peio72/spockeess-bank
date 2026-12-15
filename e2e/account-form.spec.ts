import type { Page } from "@playwright/test";
import { detail, expect, findAccount, JANE, notification, openAccounts, test } from "./helpers";

async function fillIn(page: Page, ownerId: string) {
  await page.getByRole("textbox", { name: "Owner ID" }).fill(ownerId);
  await page.getByRole("textbox", { name: "First name" }).fill("Nyota");
  await page.getByRole("textbox", { name: "Last name" }).fill("Uhura");
  await page.getByRole("textbox", { name: "Balance" }).pressSequentially("250000");
  await page.getByRole("combobox", { name: "Currency" }).click();
  await page.getByRole("option", { name: "CHF" }).click();
}

test.describe("creating an account", () => {
  test.beforeEach(async ({ page }) => {
    await openAccounts(page);
    await page.getByRole("main").getByRole("link", { name: "Create account" }).click();
    await expect(page).toHaveURL("/accounts/new");
  });

  test("adds it at the top of the list", async ({ page }) => {
    await fillIn(page, "000000042");
    await expect(page.getByRole("textbox", { name: "Balance" })).toHaveValue("2,500.00");
    await page.getByRole("button", { name: "Create" }).click();

    await expect(page).toHaveURL("/accounts");
    await expect(notification(page, "Account created successfully")).toBeVisible();
    const firstRow = page.getByRole("grid").getByRole("row").nth(1);
    await expect(firstRow).toContainText("000000042");
    await expect(firstRow).toContainText("Nyota");
    await expect(firstRow).toContainText("2,500.00");
    await expect(firstRow).toContainText("CHF");
    await expect(page.getByText("1–10 of 101")).toBeVisible();
  });
});

test.describe("editing an account", () => {
  test.beforeEach(async ({ page }) => {
    await openAccounts(page);
    const row = await findAccount(page, JANE.ownerId);
    await row.getByRole("link", { name: "Edit account" }).click();
    await expect(page).toHaveURL(`/accounts/${JANE.id}/edit`);
  });

  test("saves a new name", async ({ page }) => {
    await page.getByRole("textbox", { name: "First name" }).fill("Janet");
    await page.getByRole("button", { name: "Update" }).click();

    await expect(page).toHaveURL("/accounts");
    await expect(notification(page, "Account updated successfully")).toBeVisible();
    await expect(page.getByRole("grid").getByRole("row").nth(1)).toContainText("Janet");
  });

  test("records a new balance in the history as an adjustment", async ({ page }) => {
    await page.getByRole("textbox", { name: "Balance" }).pressSequentially("0");
    await expect(page.getByRole("textbox", { name: "Balance" })).toHaveValue("20,000.00");
    await page.getByRole("button", { name: "Update" }).click();
    await expect(page).toHaveURL("/accounts");

    await page.getByRole("grid").getByRole("row").nth(1).getByRole("link", { name: "Account details" }).click();

    await expect(detail(page, "Balance")).toHaveText("20,000.00 EUR");
    const adjustment = page.getByRole("table", { name: "Transaction history" }).getByRole("row").nth(1);
    await expect(adjustment).toContainText("Credit");
    await expect(adjustment).toContainText("+18,000.00 EUR");
    await expect(adjustment).toContainText("Balance adjustment");
  });

  test("opens with the details of the account, the currency locked, and keeps them on a reload", async ({ page }) => {
    await page.reload();

    await expect(page.getByRole("textbox", { name: "Owner ID" })).toHaveValue(JANE.ownerId);
    await expect(page.getByRole("textbox", { name: "First name" })).toHaveValue("Jane");
    await expect(page.getByRole("textbox", { name: "Balance" })).toHaveValue("2,000.00");
    await expect(page.getByRole("combobox", { name: "Currency" })).toBeDisabled();
  });
});
