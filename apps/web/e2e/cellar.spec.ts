import { expect, test } from "@playwright/test";

/**
 * Runs against the Vercel preview of each pull request, on the PR's Neon branch seeded with
 * anonymised demo data (apps/web/scripts/seed.ts). Screenshots are attached to the PR.
 */
const SEED_PASSWORD = process.env.SEED_PASSWORD || "cavepro-demo-password";

test("a signed-out visitor is sent to the sign-in page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  await page.screenshot({ path: `test-results/screenshots/sign-in-${test.info().project.name}.png`, fullPage: true });
});

test("the sommelier signs in and sees the cellar", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill("sommelier@demo.cavepro.test");
  await page.getByLabel("Mot de passe").fill(SEED_PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Ma cave")).toBeVisible();
  await expect(page.getByText("Château Lavande · Grand Vin")).toBeVisible();
  await page.screenshot({ path: `test-results/screenshots/cellar-${test.info().project.name}.png`, fullPage: true });
});
