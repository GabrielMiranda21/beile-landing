import { expect, test } from "@playwright/test";

test("automatic video reveals the Figma header, then transitions into the living background", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "intro", { timeout: 12000 });
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  await expect(page.locator("video")).toHaveCSS("object-fit", "cover");
  const videoBounds = await page.locator("video").boundingBox();
  expect(videoBounds?.height).toBe(page.viewportSize()?.height);
  expect(videoBounds?.width).toBe(page.viewportSize()?.width);
  await expect(page.locator("video")).toHaveJSProperty("muted", true);
  await expect(page.locator("video")).toHaveJSProperty("loop", false);
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => new URL(v.currentSrc).pathname)).toBe("/beile-entrance.mp4");
  await expect(page.locator(".landing")).toHaveAttribute("data-revealed", "true", { timeout: 10000 });
  await expect(page.locator("html")).not.toHaveAttribute("data-beile-opening");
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

test("preloader waits for the page background and keeps scrolling locked", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/beile-ambient.jpg", async (route) => { await held; await route.continue(); });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("brand-opening")).toBeVisible();
  await page.waitForTimeout(4500);
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "loading");
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  release();
  await expect(page.locator(".landing")).toHaveAttribute("data-stage", "intro", { timeout: 12000 });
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

test("mobile video stays hidden until playback and enters from above the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const video = page.locator("video");
  await expect(video).toHaveCSS("opacity", "0");
  await expect(page.locator(".landing")).toHaveAttribute("data-video-playing", "true", { timeout: 12000 });
  await expect(video).toHaveJSProperty("paused", false);
  await expect(video).toHaveCSS("animation-name", "star-enter-from-above");
  await video.evaluate((element) => {
    for (const animation of element.getAnimations()) { animation.pause(); animation.currentTime = 0; }
  });
  const entryBounds = await video.boundingBox();
  expect(entryBounds!.y).toBeLessThan(-150);
  expect(entryBounds!.width).toBeGreaterThan(390);
  await video.evaluate((element) => { for (const animation of element.getAnimations()) animation.finish(); });
  const finalBounds = await video.boundingBox();
  expect(finalBounds).toMatchObject({ x: 0, y: 0, width: 390, height: 844 });
});

test("centered hero displays the agenda preview without horizontal overflow", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator(".landing")).toHaveAttribute("data-stage", "ambient", { timeout: 12000 });
    const image = page.getByRole("img", { name: "Agenda da Beile com atendimentos, clientes, serviços, status e calendário." });
    await expect(image).toHaveJSProperty("complete", true);
    expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator(".hero-content")).toHaveCSS("text-align", "center");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    const preview = await page.locator(".product-preview").boundingBox();
    const introduction = await page.locator(".hero-introduction").boundingBox();
    expect(preview!.y).toBeGreaterThan(introduction!.y + introduction!.height);
    for (const selector of viewport.width <= 540 ? [".how-section"] : [".hero-introduction", ".product-section", ".how-section"]) {
      const section = await page.locator(selector).boundingBox();
      expect(section!.height).toBeGreaterThanOrEqual(viewport.height - 1);
    }
    if (viewport.width <= 540) {
      const imageBounds = await image.boundingBox();
      const shellBounds = await page.locator(".product-preview-shell").boundingBox();
      expect(Math.abs(imageBounds!.width - shellBounds!.width)).toBeLessThan(10);
      expect(preview!.y - introduction!.y - introduction!.height).toBeLessThanOrEqual(25);
    }
    await expect(page.getByText("Seu cliente agenda pelo link. Sem criar uma conta.")).toHaveCount(0);
    await expect(page.getByText("Mais espaço para o que importa")).toHaveCount(0);
    expect(Math.abs(preview!.x + preview!.width / 2 - viewport.width / 2)).toBeLessThan(2);
    if (viewport.width === 1440 || viewport.width === 390) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((img: HTMLImageElement) => img.decode());
      await expect(page.locator(".product-preview")).toHaveCSS("opacity", "1");
      await expect(page.locator(".continuation")).toHaveCSS("opacity", "1");
      await page.screenshot({ path: `test-results/hero-preview-${viewport.width}.png`, fullPage: true });
    }
  }
});

test("wheel scrolling eases into position and reduced motion disables smoothing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pular abertura" }).click({ timeout: 12000 });
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.mouse.move(1000, 400);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(399);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
test(`preview tilt follows scroll in both directions at ${viewport.width}px`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await page.goto("/");
  await page.getByRole("button", { name: "Pular abertura" }).click({ timeout: 12000 });
  const section = page.locator(".product-section");
  const shell = page.locator(".product-preview-shell");
  await expect(page.locator(".product-preview")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  const { start, distance } = await section.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const image = element.querySelector(".product-preview")!.getBoundingClientRect();
    const start = Math.max(0, image.top + scrollY - innerHeight);
    return { start, distance: bounds.bottom + scrollY - innerHeight - start };
  });
  const move = async (progress: number) => {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), start + distance * progress);
    await expect.poll(async () => Number(await section.getAttribute("data-scroll-progress"))).toBeCloseTo(Math.min(progress, 1), 2);
    return shell.evaluate((element) => parseFloat((element as HTMLElement).style.getPropertyValue("--preview-tilt")));
  };
  const early = await move(.2);
  const late = await move(.8);
  expect(late).toBeLessThan(early);
  const reversed = await move(.35);
  expect(reversed).toBeGreaterThan(late);
  expect(await move(1)).toBe(0);
  const next = await page.locator(".benefits-section").boundingBox();
  const preview = await section.boundingBox();
  expect(Math.abs(next!.y - preview!.y - preview!.height)).toBeLessThan(2);
  expect(next!.y).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  expect(await move(1.2)).toBe(0);
  await expect(page.locator(".product-detail")).toHaveCount(6);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(shell).toHaveCSS("transform", "none");
});
}

test("opening fills the viewport and blocks wheel, touch and keyboard scrolling", async ({ page }) => {
  const touch = await page.context().newCDPSession(page);
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator(".landing")).toHaveAttribute("data-stage", "intro", { timeout: 12000 });
    await page.locator("video").evaluate((video: HTMLVideoElement) => video.pause());
    await expect(page.locator("body")).toHaveCSS("position", "fixed");
    const bounds = await page.locator("video").boundingBox();
    expect(bounds!.x).toBeLessThanOrEqual(0);
    expect(bounds!.y).toBeLessThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeGreaterThanOrEqual(viewport.width - 1);
    expect(bounds!.y + bounds!.height).toBeGreaterThanOrEqual(viewport.height - 1);
    await expect(page.locator("video")).toHaveCSS("object-fit", "cover");
    await page.mouse.wheel(0, 600);
    await page.keyboard.press("PageDown");
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 150, y: 300 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 150, y: 80 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.getByRole("button", { name: "Pular abertura" }).click();
    await expect(page.locator("body")).not.toHaveCSS("position", "fixed");
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  }
});
