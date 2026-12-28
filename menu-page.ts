import type { Locator, Page } from '@playwright/test';

export class MenuPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  get menuItems(): Locator {
    return this.page.getByRole('article');
  }

  menuCard(itemName: string): Locator {
    return this.menuItems.filter({
      has: this.page.getByRole('heading', { name: itemName, exact: true }),
    });
  }

  itemDescription(card: Locator, description: string): Locator {
    return card.getByText(description, { exact: true });
  }

  itemImage(card: Locator, itemName: string): Locator {
    return card.getByRole('img', { name: itemName });
  }

  itemQuantity(card: Locator, itemName: string): Locator {
    return card.getByRole('status', { name: `${itemName} quantity` });
  }

  addItemButton(card: Locator, itemName: string): Locator {
    return card.getByRole('button', { name: `Add one ${itemName}` });
  }

  removeOneItemButton(card: Locator, itemName: string): Locator {
    return card.getByRole('button', { name: `Remove one ${itemName}` });
  }

  get cart(): Locator {
    return this.page.getByRole('region', { name: 'Cart' });
  }

  get emptyCartMessage(): Locator {
    return this.cart.getByText('Your cart is empty');
  }

  get totalItems(): Locator {
    return this.cart.getByText(/^Total Items:/);
  }

  cartItem(itemName: string): Locator {
    return this.cart.getByText(itemName, { exact: true });
  }

  cartItemQuantity(quantity: number): Locator {
    return this.cart.getByText(`Quantity: ${quantity}`, { exact: true });
  }

  removeItemFromCartButton(itemName: string): Locator {
    return this.cart.getByRole('button', { name: `Remove ${itemName} from cart` });
  }

  get customerNameInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Your Name:' });
  }

  get placeOrderButton(): Locator {
    return this.page.getByRole('button', { name: 'Place Order' });
  }
}
