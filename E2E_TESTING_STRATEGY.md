# Awesome Pizza E2E Testing Strategy

I opened [Awesome Pizza](http://localhost:3000). It has a five-pizza menu, cart controls, checkout, order lookup/status actions, and a theme toggle.

## Recommended E2E strategy

1. **Replace the sample tests:** [tests/example.spec.ts](./tests/example.spec.ts) currently tests Playwright’s website, not this app.
2. **Prioritize the main customer journey:** load the menu → add and remove pizzas → enter a name → place an order → verify the cart clears and the new order appears with `RECEIVED` status.
3. **Cover key behaviors:** empty/whitespace name and empty-cart validation; quantity controls and totals; lookup of a known and unknown order; status transitions (`RECEIVED` → `DELIVERING` → `DELIVERED`) and cancellation; theme persistence after reload.
4. **Keep tests reliable:** use role/label-based locators where possible, scope repeated `+`/`−` buttons to their pizza card, and capture the generated order ID rather than assuming it. The API uses in-memory data, so avoid depending on orders created by other tests; create and exercise an order within the same test.
5. **Run it consistently:** [playwright.config.ts](./playwright.config.ts) already has browser projects and trace-on-retry, but its `baseURL` and `webServer` are commented out. Configure them for `http://localhost:3000` and `npm start`; start with Chromium in quick feedback, then run Firefox/WebKit in CI. Add a test script to [package.json](./package.json).

As a small follow-up, give the quantity buttons descriptive accessible names (for example, “Add Margherita Pizza”) so tests and assistive technologies can identify them clearly. Include a lightweight check that menu images load and the main flow produces no browser errors.
