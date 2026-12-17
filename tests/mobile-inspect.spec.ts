import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test('cards and images remain on screen with mobile animation enabled', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pular abertura' }).click({ timeout: 12000 });
  const track = page.locator('.orbit-window');
  await track.scrollIntoViewIfNeeded();
  await expect(page.locator('.continuation')).toHaveCSS('opacity', '1');
  for (const width of [320, 390, 540, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await track.scrollIntoViewIfNeeded();
    const region = page.getByRole('region', { name: 'Recursos da Beile' });
    const active = Number(await region.getAttribute('data-active-index'));
    const card = track.locator('article').nth(active);
    await expect(card).toBeInViewport({ ratio: .8 });
    expect(await card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await track.scrollIntoViewIfNeeded();
  await page.locator('.benefits-section').screenshot({ path: 'test-results/mobile-cards.png' });
});
