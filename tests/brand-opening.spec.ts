import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
});

test("respects the minimum duration, editorial stages and replay", async ({ page }) => {

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await expect(opening.getByRole("status")).toHaveText("Alinhando órbita estelar");
  await page.clock.runFor(2000);
  await expect(opening.getByRole("status")).toHaveText("Preparando galáxia Beile");
  await page.screenshot({ path: "test-results/beile-opening-desktop.png" });
  await page.clock.runFor(1500);
  await expect(opening.getByRole("status")).toHaveText("Pronto para exibição");
  await expect(opening).toHaveAttribute("data-exiting", "false");
  await page.clock.runFor(1300);
  await expect(opening).toHaveCount(0);
  const replay = page.getByRole("button", { name: "Rever tela de carregamento" });
  await replay.click();
  await expect(opening).toBeVisible();
  await page.clock.runFor(5000);
  await expect(opening).toHaveCount(0);
  await expect(replay).toBeFocused();
});

test("never completes before the real logo response", async ({ page }) => {

  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/beile-logo.svg", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await page.clock.runFor(5000);
  await expect(opening).toHaveAttribute("data-exiting", "false");
  await expect(opening.locator(".opening-percent")).toHaveText("094%");
  release();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await page.clock.runFor(1300);
  await expect(opening).toHaveCount(0);
});

test("reduced motion disables orbits and shortens the opening", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await expect(opening.locator(".orbit-outer")).toHaveCSS("animation-name", "none");
  await page.clock.runFor(600);
  await expect(opening).toHaveCount(0);
});

test("mobile layout fits a narrow screen and image failure does not trap the visitor", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await page.clock.runFor(2000);
  const bounds = await opening.locator(".opening-progress").boundingBox();
  expect(bounds?.x).toBeGreaterThanOrEqual(0);
  expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(320);
  await page.screenshot({ path: "test-results/beile-opening-mobile.png" });
  await page.clock.runFor(3000);
  await page.route("**/beile-logo.svg", (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(opening).toBeFocused();
  await expect(opening.locator(".logo-fallback")).toBeVisible();
  await page.clock.runFor(5000);
  await expect(opening).toHaveCount(0);
});
