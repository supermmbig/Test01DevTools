import { test, expect } from '@playwright/test';

test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
  });

  test('shows title, heading and tool categories', async ({ page }) => {
    await expect(page).toHaveTitle(/DevTools/);
    await expect(page.getByRole('heading', { level: 1, name: 'Developer Tools' })).toBeVisible();
    for (const name of ['Data Conversion', 'HTML & CSS', 'Encoding & Security', 'Formatters', 'Utilities']) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    }
  });

  test('lists all 21 tools as cards', async ({ page }) => {
    await expect(page.getByRole('main').getByRole('heading', { level: 3 })).toHaveCount(21);
  });

  test('sidebar contains main groups and tools', async ({ page }) => {
    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('button', { name: 'Home' })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'JSON Formatter' })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Cron Parser' })).toBeVisible();
  });

  test('search filters the tool list', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Search tools...' }).fill('json');
    const cards = page.getByRole('main').getByRole('heading', { level: 3 });
    await expect(cards.filter({ hasText: 'JSON Formatter' })).toBeVisible();
    await expect(cards.filter({ hasText: 'Cron Parser' })).toHaveCount(0);
  });

  test('clicking a tool card opens the tool page', async ({ page }) => {
    await page.getByRole('link', { name: /JSON Formatter/ }).click();
    await expect(page).toHaveURL(/\/en\/tools\/json$/);
    await expect(page.getByRole('heading', { level: 1, name: 'JSON Formatter' })).toBeVisible();
  });

  test('switches language to Thai', async ({ page }) => {
    await page.getByRole('button', { name: 'TH' }).click();
    await expect(page).toHaveURL(/\/th/);
  });

  test('toggles dark mode', async ({ page }) => {
    const html = page.locator('html');
    const before = (await html.getAttribute('class')) ?? '';
    await page.getByRole('button', { name: 'Dark Mode' }).click();
    await expect(html).not.toHaveAttribute('class', before);
  });
});
