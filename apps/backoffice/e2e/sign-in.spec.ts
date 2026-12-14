import { expect, test } from "@playwright/test";

/**
 * Runs against the Vercel preview of each pull request. Signing in needs a TOTP code, so for now only the
 * signed-out path is covered.
 */
test("a signed-out visitor is sent to the admin sign-in page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByText("Connexion administrateur")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuer" })).toBeVisible();
  await page.screenshot({ path: `test-results/screenshots/sign-in-${test.info().project.name}.png`, fullPage: true });
});
