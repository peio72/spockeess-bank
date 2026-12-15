import { chooseAccount, detail, expect, findAccount, JANE, JOHN, notification, openAccounts, test } from "./helpers";

test.beforeEach(async ({ page }) => {
  await openAccounts(page);
  const row = await findAccount(page, JANE.ownerId);
  await row.getByRole("link", { name: "Transfer to account" }).click();
  await expect(page).toHaveURL(`/transfer?to=${JANE.id}`);
});

test("opens with the destination and its currency filled in, ready for the source", async ({ page }) => {
  await expect(page.getByRole("combobox", { name: "To account" })).toHaveValue(JANE.label);
  await expect(page.getByRole("combobox", { name: "Currency" })).toHaveText("EUR");
  await expect(page.getByRole("combobox", { name: "From account" })).toBeFocused();
});

test("refuses more than the source account holds, before any review", async ({ page }) => {
  await chooseAccount(page, "From account", JOHN.label);
  // 2,000.00 EUR is 2,380.95 USD at the demo rate, more than John's 1,500.00 USD.
  await page.getByRole("textbox", { name: "Amount" }).pressSequentially("200000");
  await expect(page.getByText("Insufficient funds in the source account")).toBeVisible();

  await page.getByRole("button", { name: "Transfer", exact: true }).click();
  await expect(page.getByRole("button", { name: "Confirm transfer" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Amount" })).toBeEditable();
});

test("transfers money between two currencies", async ({ page }) => {
  await page.getByRole("textbox", { name: "Amount" }).pressSequentially("10000");
  await expect(page.getByRole("textbox", { name: "Amount" })).toHaveValue("100.00");
  await page.getByRole("textbox", { name: "Description" }).fill("Rent");
  await chooseAccount(page, "From account", JOHN.label);

  // 100.00 EUR is 119.05 USD at the demo rate.
  await expect(page.getByText("Balance: 1,500.00 USD → 1,380.95 USD after transfer")).toBeVisible();
  await expect(page.getByText("Balance: 2,000.00 EUR → 2,100.00 EUR after transfer")).toBeVisible();

  await page.getByRole("button", { name: "Transfer", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Amount" })).not.toBeEditable();
  await page.getByRole("button", { name: "Confirm transfer" }).click();

  await expect(page.getByRole("status")).toContainText("Transferring funds");
  await expect(page).toHaveURL("/accounts", { timeout: 10_000 });
  await expect(notification(page, "Funds transferred successfully")).toBeVisible();

  // The list comes back as it was left, still searched for Jane, with the new balances.
  await expect(await findAccount(page, JANE.ownerId)).toContainText("2,100.00");
  await expect(await findAccount(page, JOHN.ownerId)).toContainText("1,380.95");

  const jane = await findAccount(page, JANE.ownerId);
  await jane.getByRole("link", { name: "Account details" }).click();
  await expect(detail(page, "Balance")).toHaveText("2,100.00 EUR");
  const credit = page.getByRole("table", { name: "Transaction history" }).getByRole("row").nth(1);
  await expect(credit).toContainText("Credit");
  await expect(credit).toContainText("+100.00 EUR");
  await expect(credit).toContainText("2,100.00 EUR");
  await expect(credit).toContainText(JOHN.label);
  await expect(credit).toContainText("Rent");

  // The dashboard is computed by the server too: it counts the new transfer.
  await page.goto("/dashboard");
  // While the page streams in, WebKit can hold two copies of the figure for a moment.
  await expect(detail(page, "Transfers made").first()).toHaveText("61");
});

test("starts a second transfer afresh, after the first one went through", async ({ page }) => {
  await page.getByRole("textbox", { name: "Amount" }).pressSequentially("10000");
  await chooseAccount(page, "From account", JOHN.label);
  await page.getByRole("button", { name: "Transfer", exact: true }).click();
  await page.getByRole("button", { name: "Confirm transfer" }).click();
  await expect(page).toHaveURL("/accounts", { timeout: 10_000 });

  // Back at the same address, Next shows the page it kept: the form must not come back mid-transfer.
  const jane = await findAccount(page, JANE.ownerId);
  await jane.getByRole("link", { name: "Transfer to account" }).click();
  await expect(page).toHaveURL(`/transfer?to=${JANE.id}`);
  await expect(page.getByRole("status")).not.toBeVisible();
  await expect(page.getByRole("textbox", { name: "Amount" })).toHaveValue("0.00");
  await expect(page.getByRole("textbox", { name: "Amount" })).toBeEditable();
});
