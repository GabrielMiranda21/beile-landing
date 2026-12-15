import { expect, test } from "@playwright/test";

test("motion study can be paused, scrubbed and previewed with readable copy", async ({ page }) => {
  await page.goto("/teste-hero");
  await expect.poll(() => page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBeGreaterThan(300);
  const timeline = page.getByRole("slider", { name: "Posição da animação" });
  await timeline.fill("3");
  await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible();
  await expect(page.getByText("02 / Espiral")).toBeVisible();
  await page.screenshot({ path: "test-results/hero-spiral.png" });
  await timeline.fill("4.5");
  await page.screenshot({ path: "test-results/hero-expansion.png" });
  await timeline.fill("8");
  await page.getByRole("checkbox", { name: "Prévia com texto" }).check();
  await expect(page.getByRole("heading", { name: /Seu cliente escolhe o horário/ })).toBeVisible();
  await expect(page.locator("section")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "test-results/hero-dust.png" });
  await page.getByRole("button", { name: "Recomeçar" }).click();
  await expect(page.getByRole("button", { name: "Pausar" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await timeline.fill("3");
  await page.screenshot({ path: "test-results/hero-mobile.png" });
  expect(await page.locator("body").evaluate((body) => body.scrollWidth <= innerWidth)).toBe(true);
});
