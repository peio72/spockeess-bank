import { detail, expect, findAccount, JANE, notification, openAccounts, test } from "./helpers";

test.beforeEach(async ({ page }) => {
  await openAccounts(page);
});

test("lists the 100 demo accounts, ten per page", async ({ page }) => {
  const grid = page.getByRole("grid", { name: "Accounts" });

  // One header row and ten accounts.
  await expect(grid.getByRole("row")).toHaveCount(11);
  await expect(page.getByText("1–10 of 100")).toBeVisible();

  await page.getByRole("button", { name: "Go to next page" }).click();
  await expect(page.getByText("11–20 of 100")).toBeVisible();
});

test("searches across the columns", async ({ page }) => {
  const row = await findAccount(page, JANE.ownerId);

  await expect(row).toContainText("Jane");
  await expect(row).toContainText("2,000.00");
  await expect(row).toContainText("EUR");
  await expect(page.getByText("1–1 of 1")).toBeVisible();
});

test("opens the details of an account from its row", async ({ page }) => {
  const row = await findAccount(page, JANE.ownerId);

  await row.getByRole("gridcell", { name: "Jane" }).click();

  await expect(page).toHaveURL(`/accounts/${JANE.id}`);
  await expect(detail(page, "Owner ID")).toHaveText(JANE.ownerId);
  await expect(detail(page, "First name")).toHaveText("Jane");
  await expect(detail(page, "Balance")).toHaveText("2,000.00 EUR");
  await expect(page.getByText("No transactions yet.")).toBeVisible();
});

test("shows the history of an account that has one", async ({ page }) => {
  // The most recently active account is listed first.
  await page.getByRole("grid").getByRole("row").nth(1).getByRole("link", { name: "Account details" }).click();

  const history = page.getByRole("table", { name: "Transaction history" });
  await expect(history.getByRole("row").nth(1)).toContainText(/Credit|Debit/);
});

test("deletes an empty account after a confirmation, for every visitor", async ({ page, browser }) => {
  // Grace Martinez holds no money in the demo data: only such an account can be deleted.
  const row = await findAccount(page, "842115907");

  await row.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete this account?" });
  await expect(dialog).toContainText("Grace Martinez · 842115907 · RUB");
  // Opening the dialog must not have opened the account page as well.
  await expect(page).toHaveURL("/accounts");
  await dialog.getByRole("button", { name: "Delete" }).click();

  await expect(notification(page, "Account deleted successfully")).toBeVisible();
  await expect(row).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search accounts" }).clear();
  await expect(page.getByText("1–10 of 99")).toBeVisible();

  // The bank holds the change, not the page: it survives a reload and shows in another browser.
  await page.reload();
  await expect(page.getByText("1–10 of 99")).toBeVisible();
  const elsewhere = await (await browser.newContext()).newPage();
  await openAccounts(elsewhere);
  await expect(elsewhere.getByText("1–10 of 99")).toBeVisible();
  await elsewhere.context().close();
});
