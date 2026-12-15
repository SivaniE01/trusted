import { expect, test, type Page } from "@playwright/test";

/** Load a page and wait until React has hydrated (ModalProvider sets html[data-ready]). */
async function open(page: Page, path = "/") {
  await page.goto(path);
  await page.locator("html[data-ready]").waitFor({ state: "attached" });
}

/** True when /api/health reports the database up (DB-backed flows are skipped otherwise). */
async function databaseUp(page: Page) {
  const res = await page.request.get("/api/health");
  return res.ok();
}

test.describe("landing page", () => {
  test("renders every POC section with its anchor id", async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle(/TrustedtrAiner — Become Trusted With AI/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("DON'T JUST USE AI.");
    for (const id of ["top", "signal", "programs", "method", "outcomes", "employers", "spatial-testimonials"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test("clicking a course card opens its page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.locator(".program-card", { hasText: "AI Leadership" }).getByRole("heading").click();
    await expect(page).toHaveURL(/\/courses\/ai-leadership$/);
    await expect(page.getByRole("heading", { level: 1, name: "AI Leadership" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", /^mailto:/);
  });

  test("course cards work from the keyboard", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard only");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.getByRole("link", { name: "View AI Practitioner" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/courses\/ai-practitioner$/);
  });

  test("method portal opens, rotates and closes", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.getByRole("button", { name: "Open 3D Academy Portal" }).click();
    const dialog = page.getByRole("dialog", { name: "How the academy works" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".portal-card.active h3")).toHaveText("LEARN WITH SIGNAL");
    await dialog.getByRole("button", { name: "Next card" }).click();
    await expect(dialog.locator(".portal-card.active h3")).toHaveText("BUILD UNDER PRESSURE");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("reduced motion shows the standard (non-cinematic) page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await expect(page.locator("html")).not.toHaveClass(/cine/);
    await page.locator('a[href="/#outcomes"]').first().click();
    await expect(page.locator("#outcomes")).toBeInViewport();
  });

  test("cinematic mode turns off on the first Tab press", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard only");
    await open(page);
    await expect(page.locator("html")).toHaveClass(/cine/);
    /* appears once the engine runs, so the Tab listener is attached by then (data-ready can come earlier) */
    await expect(page.getByRole("button", { name: "Switch to standard scrolling" })).toBeAttached({ timeout: 20_000 });
    await page.keyboard.press("Tab");
    await expect(page.locator("html")).not.toHaveClass(/cine/);
  });

  test("legal pages and 404", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
    await page.goto("/terms");
    await expect(page.getByRole("heading", { level: 1, name: "Terms of use" })).toBeVisible();
    const res = await page.goto("/definitely-not-a-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("didn’t make the cohort.")).toBeVisible();
  });
});

test.describe("buying (needs the database)", () => {
  test("adding a course while signed out asks to sign in", async ({ page }) => {
    test.skip(!(await databaseUp(page)), "database not configured");
    await page.goto("/courses/python-for-ai");
    await page.getByRole("button", { name: "Enrol now" }).click();
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fcourses%2Fpython-for-ai%3Fadd%3D1$/);
  });

  test("assessment recommends a course and links to it", async ({ page }) => {
    test.skip(!(await databaseUp(page)), "database not configured");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page
      .locator("#faq")
      .getByRole("button", { name: /take the assessment/i })
      .click();
    const dialog = page.getByRole("dialog");
    // two "lead" votes (next-year, accountable-for) → AI Leadership
    for (const answer of [
      /built into how i work/i,
      /built prompts or workflows/i,
      /check it against a trusted source/i,
      /read and tweak scripts/i,
      /leading ai adoption/i,
      /a team, a budget/i,
      /not knowing where to start/i,
    ]) {
      await dialog.getByRole("button", { name: answer }).click();
    }
    await dialog.getByRole("link", { name: "View AI Leadership" }).click({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/courses\/ai-leadership$/);
  });
});
