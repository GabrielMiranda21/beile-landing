import { expect, test } from "@playwright/test";

test("stacked carousel drags smoothly and supports keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 12000 });
  const region = page.getByRole("region", { name: "Recursos da Beile" });
  const track = region.locator(".orbit-window");
  await track.scrollIntoViewIfNeeded();
  await expect(region.locator("article:visible")).toHaveCount(5);
  await expect(region.getByRole("button")).toHaveCount(0);
  const cards = region.locator("article");
  expect((await cards.nth(0).boundingBox())!.width).toBeGreaterThan((await cards.nth(1).boundingBox())!.width);
  const box = (await track.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 180);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 200, box.y + 180, { steps: 12 });
  await page.mouse.up();
  await expect(region).toHaveAttribute("data-active-index", "1");
  await track.focus();
  await page.keyboard.press("End");
  await expect(region).toHaveAttribute("data-active-index", "5");
  await page.keyboard.press("ArrowRight");
  await expect(region).toHaveAttribute("data-active-index", "0");
});

test("automatic transition pauses during interaction", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pular abertura" }).click({ timeout: 12000 });
  const region = page.getByRole("region", { name: "Recursos da Beile" });
  await region.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(region).toHaveAttribute("data-autoplay", "true");
  await expect(region).toHaveAttribute("data-active-index", "1", { timeout: 7000 });
  await region.locator(".orbit-window").hover();
  await expect(region).toHaveAttribute("data-autoplay", "false");
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  test("swipes without overflowing the screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 12000 });
    const region = page.getByRole("region", { name: "Recursos da Beile" });
    const track = region.locator(".orbit-window");
    await track.scrollIntoViewIfNeeded();
    const box = (await track.boundingBox())!;
    const y = Math.round(box.y + 180);
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 280, y }] });
    for (const x of [240, 200, 160, 120]) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(region).toHaveAttribute("data-active-index", "1");
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
});
