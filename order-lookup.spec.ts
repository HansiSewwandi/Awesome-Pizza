import { expect, test, type APIRequestContext } from '@playwright/test';

type MenuItem = {
  name: string;
};

type Order = {
  id: string;
  sender: string;
  status: string;
  contents: Array<{ name: string; quantity: number }>;
};

async function createOrder(request: APIRequestContext): Promise<Order> {
  const menuResponse = await request.get('/api/daily-menu');
  expect(menuResponse.ok(), 'daily menu API request should succeed').toBe(true);

  const menu: { success: boolean; data: MenuItem[] } = await menuResponse.json();
  expect(menu.success).toBe(true);
  expect(menu.data.length).toBeGreaterThan(0);

  const orderData = {
    sender: 'Order Lookup Test',
    contents: [{ name: menu.data[0].name, quantity: 2 }],
  };
  const response = await request.post('/api/orders', { data: orderData });
  expect(response.status()).toBe(201);

  const payload: { success: boolean; data: Order } = await response.json();
  expect(payload.success).toBe(true);
  return payload.data;
}

test.describe('order lookup', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Order Management' })).toBeVisible();
  });

  test('shows details for an existing order looked up by pressing Enter', async ({ page, request }) => {
    const order = await createOrder(request);
    const orderIdInput = page.getByRole('textbox', { name: 'Order ID:' });

    const lookupResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/orders/${order.id}`) &&
        response.request().method() === 'GET',
    );
    await orderIdInput.fill(order.id);
    await orderIdInput.press('Enter');
    const response = await lookupResponse;

    expect(response.status()).toBe(200);
    await expect(page.getByText('Order found', { exact: true })).toBeVisible();

    const orderDetails = page.locator('#order-details');
    await expect(orderDetails).toBeVisible();
    await expect(orderDetails.getByText(order.id, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(order.sender, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(order.status, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(order.contents[0].name, { exact: true })).toBeVisible();
    await expect(orderDetails.getByText(`×${order.contents[0].quantity}`, { exact: true })).toBeVisible();
  });

  test('shows an error and hides prior details for an unknown order ID', async ({ page, request }) => {
    const existingOrder = await createOrder(request);
    const orderIdInput = page.getByRole('textbox', { name: 'Order ID:' });
    const lookupButton = page.getByRole('button', { name: 'Look Up Order' });
    const orderDetails = page.locator('#order-details');

    await orderIdInput.fill(existingOrder.id);
    await lookupButton.click();
    await expect(orderDetails).toBeVisible();

    const unknownId = `unknown-${Date.now()}`;
    const lookupResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/orders/${unknownId}`) &&
        response.request().method() === 'GET',
    );
    await orderIdInput.fill(unknownId);
    await lookupButton.click();
    const response = await lookupResponse;

    expect(response.status()).toBe(404);
    await expect(page.getByText(`Order not found: Order with ID '${unknownId}' not found`)).toBeVisible();
    await expect(orderDetails).toBeHidden();
  });

  test('asks for an order ID when lookup is submitted empty', async ({ page }) => {
    await page.getByRole('button', { name: 'Look Up Order' }).click();

    await expect(page.getByText('Please enter an order ID', { exact: true })).toBeVisible();
    await expect(page.locator('#order-details')).toBeHidden();
  });
});
