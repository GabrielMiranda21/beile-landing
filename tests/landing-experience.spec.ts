import { expect, test } from "@playwright/test";

test("automatic video reveals the Figma header, then transitions into the living background", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "intro", { timeout: 12000 });
  await expect(page.locator("video")).toHaveJSProperty("muted", true);
  await expect(page.locator("video")).toHaveJSProperty("loop", false);
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => new URL(v.currentSrc).pathname)).toBe("/beile-entrance.mp4");
  await expect(page.locator(".landing")).toHaveAttribute("data-revealed", "true", { timeout: 10000 });
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 10000 });
  await expect(page.locator("video")).toHaveCSS("opacity", "0");
  await expect(page.locator(".hero-title")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "test-results/landing-desktop.png" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Uma agenda que acompanha");
  await page.getByRole("button", { name: "Cadastre-se", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Ver como funciona" }).click();
  await expect(page).toHaveURL(/#como-funciona$/);
  await expect(page.getByRole("heading", { name: "Prepare seu espaço" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("header and hero fit mobile and tablet and replay is available", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 10000 });
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => new URL(v.currentSrc).pathname)).toBe("/beile-entrance-mobile.mp4");
  await expect(page.locator(".hero-title")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "test-results/landing-mobile.png" });
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator("body").evaluate((body) => body.scrollWidth <= innerWidth)).toBe(true);
    const capsule = await page.locator(".header-capsule").boundingBox();
    expect(capsule!.width).toBeLessThanOrEqual(width);
    const expected = width <= 900 ? "/beile-entrance-mobile.mp4" : "/beile-entrance.mp4";
    await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => new URL(v.currentSrc).pathname)).toBe(expected);
  }
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Fechar", exact: true }).click();
  const replay = page.getByRole("button", { name: "Rever tela de carregamento" });
  await replay.click();
  await expect(page.getByTestId("brand-opening")).toBeVisible();
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 10000 });
  await expect(replay).toBeFocused();
});

test("blocked video falls back to a usable hero", async ({ page }) => {
  await page.route("**/beile-entrance.mp4", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 12000 });
  await expect(page.getByRole("button", { name: "Criar minha página" })).toBeVisible();
});
