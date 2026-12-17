import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
});

test("loading prepares real media before starting the automatic intro", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(3);
  await page.clock.runFor(32);
  await expect(page.locator(".landing")).toHaveAttribute("data-resources-ready", "true");
  await expect(opening).toHaveCSS("background-image", /radial-gradient/);
  await expect(opening).not.toHaveCSS("background-image", /url\(/);
  await expect(page.locator("video")).toHaveAttribute("poster", "/beile-intro.jpg");
  await expect(page.locator("video")).toHaveCSS("opacity", "0");
  await expect(page.locator("video")).toHaveJSProperty("paused", true);
  await page.clock.runFor(2000);
  await expect(opening.getByRole("status")).toHaveText("Preparando galáxia Beile");
  await page.clock.runFor(1500);
  await expect(opening.getByRole("status")).toHaveText("Pronto para exibição");
  await page.clock.runFor(1200);
  await expect(opening).toHaveCount(0);
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "intro");
  await expect(page.getByRole("button", { name: "Pular abertura" })).toBeVisible();
});

test("mobile loading has a clean gradient while the video stays paused", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await page.clock.runFor(2400);
  await expect(opening).toBeVisible();
  await expect(opening).toHaveCSS("background-image", /radial-gradient/);
  await expect(opening).not.toHaveCSS("background-image", /url\(/);
  await expect(opening).toHaveCSS("opacity", "1");
  await expect(page.locator("video")).toHaveCSS("opacity", "0");
  await expect(page.locator("video")).toHaveJSProperty("paused", true);
  await expect(page.locator("video")).toHaveJSProperty("currentTime", 0);
});

test("never finishes loading before the logo response", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/beile-logo.svg", async (route) => { await gate; await route.continue(); });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await page.clock.runFor(5000);
  await expect(opening.locator(".opening-percent")).toHaveText("094%");
  release();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await page.clock.runFor(32);
  await expect(page.locator(".landing")).toHaveAttribute("data-resources-ready", "true");
  await page.clock.runFor(1300);
  await expect(opening).toHaveCount(0);
});

test("reduced motion skips the video and reveals the final scene", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await expect(opening.locator("img")).toHaveJSProperty("complete", true);
  await page.clock.runFor(32);
  await expect(page.locator(".landing")).toHaveAttribute("data-resources-ready", "true");
  await page.clock.runFor(700);
  await expect(opening).toHaveCount(0);
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient");
  await expect(page.locator("video")).toHaveJSProperty("paused", true);
  await expect(page.locator(".ambient-star").first()).toHaveCSS("animation-name", "none");
});

test("a failed image cannot trap the visitor", async ({ page }) => {
  await page.route("**/beile-logo.svg", (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByTestId("brand-opening");
  await expect(opening).toBeFocused();
  await expect(opening.locator(".logo-fallback")).toBeVisible();
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(3);
  await page.clock.runFor(32);
  await expect(page.locator(".landing")).toHaveAttribute("data-resources-ready", "true");
  await page.clock.runFor(5000);
  await expect(opening).toHaveCount(0);
  await page.getByRole("button", { name: "Pular abertura" }).click();
  await expect(page.locator(".landing")).toHaveAttribute("data-revealed", "true");
});
