import { expect, test, type APIRequestContext } from '@playwright/test';
import { MenuPage } from './pages/menu-page';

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
    const menuPage = new MenuPage(page);
    await menuPage.goto();
    await expect(page.getByRole('heading', { name: "Today's Menu" })).toBeVisible();
  });

  test('shows each backend menu item with its description and loaded image', async ({ page, request }) => {
    const menuPage = new MenuPage(page);
    const menuItems = await getDailyMenu(request);
    await expect(menuPage.menuItems).toHaveCount(menuItems.length);

    for (const item of menuItems) {
      const menuCard = menuPage.menuCard(item.name);

      await expect(menuCard).toHaveCount(1);
      await expect(menuPage.itemDescription(menuCard, item.description)).toBeVisible();

      const image = menuPage.itemImage(menuCard, item.name);
      await expect(image).toBeVisible();
      await expect(image).toHaveAttribute('src', item.imageUrl);
      await expect
        .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
        .toBeGreaterThan(0);
    }
  });

  test('updates quantities and cart totals when a menu item is added or removed', async ({ page, request }) => {
    const menuPage = new MenuPage(page);
    const [item] = await getDailyMenu(request);
    const menuCard = menuPage.menuCard(item.name);
    const quantity = menuPage.itemQuantity(menuCard, item.name);

    await expect(menuPage.emptyCartMessage).toBeVisible();
    await expect(menuPage.placeOrderButton).toBeDisabled();

    await menuPage.addItemButton(menuCard, item.name).click();
    await menuPage.addItemButton(menuCard, item.name).click();

    await expect(quantity).toHaveText('2');
    await expect(menuPage.cartItem(item.name)).toBeVisible();
    await expect(menuPage.cartItemQuantity(2)).toBeVisible();
    await expect(menuPage.totalItems).toHaveText('Total Items: 2');

    await menuPage.customerNameInput.fill('Test Customer');
    await expect(menuPage.placeOrderButton).toBeEnabled();

    await menuPage.removeOneItemButton(menuCard, item.name).click();
    await expect(quantity).toHaveText('1');
    await expect(menuPage.totalItems).toHaveText('Total Items: 1');

    await menuPage.removeItemFromCartButton(item.name).click();
    await expect(quantity).toHaveText('0');
    await expect(menuPage.cartItem(item.name)).toHaveCount(0);

    await expect(menuPage.emptyCartMessage).toBeVisible();
    await expect(menuPage.totalItems).toHaveText('Total Items: 0');
    await expect(menuPage.placeOrderButton).toBeDisabled();
  });
});
