import { expect, test, type APIRequestContext } from '@playwright/test';

type MenuItem = {
  name: string;
  description: string;
  imageUrl: string;
};

type CreatedOrder = {
  id: string;
  sender: string;
  status: 'RECEIVED';
  contents: Array<{ name: string; quantity: number }>;
};

async function getDailyMenu(request: APIRequestContext): Promise<MenuItem[]> {
  const response = await request.get('/api/daily-menu');
  expect(response.ok(), 'daily menu API request should succeed').toBe(true);

  const payload: { success: boolean; data: MenuItem[] } = await response.json();
  expect(payload.success).toBe(true);
  expect(payload.data.length).toBeGreaterThan(0);

  return payload.data;
}

test.describe('order placement', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Today's Menu" })).toBeVisible();
  });

  test('requires a customer name and at least one item', async ({ page, request }) => {
    const [item] = await getDailyMenu(request);
    const menuCard = page
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { name: item.name, exact: true }) });
    const placeOrderButton = page.getByRole('button', { name: 'Place Order' });
    const customerName = page.getByRole('textbox', { name: 'Your Name:' });

    await expect(placeOrderButton).toBeDisabled();

    await customerName.fill('   ');
    await menuCard.getByRole('button', { name: `Add one ${item.name}` }).click();
    await expect(placeOrderButton).toBeDisabled();

    await customerName.fill('Test Customer');
    await expect(placeOrderButton).toBeEnabled();

    await menuCard.getByRole('button', { name: `Remove one ${item.name}` }).click();
    await expect(placeOrderButton).toBeDisabled();
  });

  test('places an order and shows the created order details', async ({ page, request }) => {
    const [item] = await getDailyMenu(request);
    const menuCard = page
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { name: item.name, exact: true }) });
    const cart = page.getByRole('region', { name: 'Cart' });
    const customerName = 'Playwright Customer';
    const quantity = 2;

    await menuCard.getByRole('button', { name: `Add one ${item.name}` }).click();
    await menuCard.getByRole('button', { name: `Add one ${item.name}` }).click();
    await page.getByRole('textbox', { name: 'Your Name:' }).fill(customerName);

    const placeResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/orders') && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Place Order' }).click();
    const response = await placeResponse;

    expect(response.status()).toBe(201);
    const payload: { success: boolean; data: CreatedOrder } = await response.json();
    expect(payload.success).toBe(true);
    expect(payload.data).toMatchObject({
      sender: customerName,
      status: 'RECEIVED',
      contents: [{ name: item.name, quantity }],
    });

    await expect(page.getByText(`Order placed successfully! Order ID: ${payload.data.id}`)).toBeVisible();
    await expect(cart.getByText('Your cart is empty')).toBeVisible();
    await expect(cart.getByText('Total Items: 0')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Your Name:' })).toHaveValue('');
    await expect(page.getByRole('textbox', { name: 'Order ID:' })).toHaveValue(payload.data.id);

    const orderDetails = page.locator('#order-details');
    await expect(orderDetails).toBeVisible();
    await expect(orderDetails.getByText(payload.data.id, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(customerName, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText('RECEIVED', { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(item.name, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(`×${quantity}`, { exact: true })).toBeVisible();

    const lookupResponse = await request.get(`/api/orders/${payload.data.id}`);
    expect(lookupResponse.ok()).toBe(true);
    const lookupPayload: { success: boolean; data: CreatedOrder } = await lookupResponse.json();
    expect(lookupPayload.data).toEqual(payload.data);
  });
});
