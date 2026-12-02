import { test, expect } from '@playwright/test';

const tools = [
  { path: 'json', heading: 'JSON Formatter' },
  { path: 'yaml', heading: 'YAML ↔ JSON' },
  { path: 'base64', heading: 'Base64' },
  { path: 'jwt', heading: 'JWT Decoder' },
  { path: 'uuid', heading: 'UUID Generator' },
  { path: 'cron', heading: 'Cron Expression Parser' },
];

for (const { path, heading } of tools) {
  test(`tool page /en/tools/${path} loads`, async ({ page }) => {
    await page.goto(`/en/tools/${path}`);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  });
}

test('JSON Formatter: action buttons are disabled when input is empty', async ({ page }) => {
  await page.goto('/en/tools/json');
  for (const name of ['Format', 'Minify', 'Validate']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeDisabled();
  }
});

test('JSON Formatter: formats input', async ({ page }) => {
  await page.goto('/en/tools/json');
  await page.getByRole('textbox').first().click();
  await page.keyboard.type('{"a":1,"b":[1,2]}');
  const format = page.getByRole('button', { name: 'Format', exact: true });
  await expect(format).toBeEnabled();
  await format.click();
  await expect(page.getByRole('main')).toContainText('"b": [');
});

test('sidebar navigation moves between tools', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('navigation').getByRole('button', { name: 'Base64', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/tools\/base64$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Base64' })).toBeVisible();
});
