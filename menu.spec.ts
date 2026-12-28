import { expect, test, type APIRequestContext } from '@playwright/test';

type MenuItem = {
  name: string;
  description: string;
  imageUrl: string;
};

async function getDailyMenu(request: APIRequestContext): Promise<MenuItem[]> {
  const response = await request.get('/api/daily-menu');
  expect(response.ok(), 'daily menu API request should succeed').toBe(true);

  const payload: { success: boolean; data: MenuItem[] } = await response.json();
  expect(payload.success).toBe(true);
  expect(Array.isArray(payload.data)).toBe(true);
  expect(payload.data.length).toBeGreaterThan(0);

  return payload.data;
}

test.describe('daily menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Today's Menu" })).toBeVisible();
  });

  test('shows each backend menu item with its description and loaded image', async ({ page, request }) => {
    const menuItems = await getDailyMenu(request);
    await expect(page.getByRole('article')).toHaveCount(menuItems.length);

    for (const item of menuItems) {
      const menuCard = page
        .getByRole('article')
        .filter({ has: page.getByRole('heading', { name: item.name, exact: true }) });

      await expect(menuCard).toHaveCount(1);
      await expect(menuCard.getByText(item.description, { exact: true })).toBeVisible();

      const image = menuCard.getByRole('img', { name: item.name });
      await expect(image).toBeVisible();
      await expect(image).toHaveAttribute('src', item.imageUrl);
      await expect
        .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
        .toBeGreaterThan(0);
    }
  });

  test('updates quantities and cart totals when a menu item is added or removed', async ({ page, request }) => {
    const [item] = await getDailyMenu(request);
    const menuCard = page
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { name: item.name, exact: true }) });
    const cart = page.getByRole('region', { name: 'Cart' });
    const placeOrderButton = page.getByRole('button', { name: 'Place Order' });
    const customerName = page.getByRole('textbox', { name: 'Your Name:' });
    const quantity = menuCard.getByRole('status', {
      name: `${item.name} quantity`,
    });

    await expect(cart.getByText('Your cart is empty')).toBeVisible();
    await expect(placeOrderButton).toBeDisabled();

    await menuCard.getByRole('button', { name: `Add one ${item.name}` }).click();
    await menuCard.getByRole('button', { name: `Add one ${item.name}` }).click();

    await expect(quantity).toHaveText('2');
    await expect(cart.getByText(item.name, { exact: true })).toBeVisible();
    await expect(cart.getByText('Quantity: 2')).toBeVisible();
    await expect(cart.getByText('Total Items: 2')).toBeVisible();

    await customerName.fill('Test Customer');
    await expect(placeOrderButton).toBeEnabled();

    await menuCard.getByRole('button', { name: `Remove one ${item.name}` }).click();
    await expect(quantity).toHaveText('1');
    await expect(cart.getByText('Total Items: 1')).toBeVisible();

    await cart.getByRole('button', { name: `Remove ${item.name} from cart` }).click();
    await expect(quantity).toHaveText('0');
    await expect(cart.getByText(item.name, { exact: true })).toHaveCount(0);

    await expect(cart.getByText('Your cart is empty')).toBeVisible();
    await expect(cart.getByText('Total Items: 0')).toBeVisible();
    await expect(placeOrderButton).toBeDisabled();
  });
});
