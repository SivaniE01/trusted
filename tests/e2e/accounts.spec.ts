import { expect, test } from "@playwright/test";

/* Signed-out behaviour only: the full sign-up flow needs the emailed link, which e2e can't read. */

test("the account page sends signed-out visitors to sign in", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount$/);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("sign-up validates before sending anything", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill("not-an-email");
  const submit = page.getByRole("button", { name: "Create account" });
  await expect(submit).toBeEnabled({ timeout: 15_000 });
  await submit.click();
  await expect(page.getByText("Please enter a valid email")).toBeVisible();
  await expect(page.getByText("Use at least 10 characters")).toBeVisible();
});
