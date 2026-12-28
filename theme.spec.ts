import { expect, test } from '@playwright/test';

test('switches to dark theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('theme'));
  await page.goto('/');

  const themeToggle = page.getByRole('button', { name: 'Toggle dark theme' });
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');

  await themeToggle.click();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(themeToggle).toHaveText('☀️');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('theme')))
    .toBe('dark');
});
