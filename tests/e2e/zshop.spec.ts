import { expect, test } from "@playwright/test";

// Runs last: uses the generator published by admin.spec.ts.
test("bag, checkout, demo payment, admin fulfilment and tracking", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill("spv-dev-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.goto("/admin/delivery");
  await page.getByLabel("New area name").fill("Lagos");
  await page.getByLabel("New area fee").fill("7,500");
  await page.getByRole("button", { name: "Add area" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/p/quiet-inverter-generator");
  await page.getByRole("button", { name: "Add to bag" }).first().click();
  const bag = page.getByRole("dialog", { name: "Your bag" });
  await expect(bag).toContainText("₦450,000");
  expect(decodeURIComponent((await bag.getByRole("link", { name: "Order on WhatsApp" }).getAttribute("href"))!)).toContain("Quiet inverter generator x1");
  await bag.getByRole("link", { name: "Checkout" }).click();

  await page.getByLabel("Full name").fill("Test Shopper");
  await page.getByLabel("Phone number").fill("12345");
  await page.getByLabel("Email for your receipt").fill("shopper@example.com");
  await page.getByLabel("Delivery area").selectOption({ label: "Lagos (₦7,500)" });
  await page.getByLabel("Delivery address").fill("1 Test Street, Ikeja");
  await page.getByRole("button", { name: "Pay with Paystack" }).click();
  await expect(page.getByText("Enter a Nigerian phone number")).toBeVisible();
  await page.getByLabel("Phone number").fill("08012345678");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Pay with Paystack" }).click();
  await page.getByRole("button", { name: "Complete demo payment" }).click();
  await expect(page.getByRole("heading", { name: "Thank you, your order is in" })).toBeVisible();
  await expect(page.getByText("₦457,500")).toBeVisible();
  const orderUrl = page.url();
  expect((await page.goto(orderUrl.split("?")[0]))!.status()).toBe(404);

  await page.goto("/p/quiet-inverter-generator");
  await expect(page.getByRole("button", { name: "Add to bag" })).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/orders");
  await page.getByRole("button", { name: "Mark packed" }).click();
  await expect(page.getByRole("button", { name: "Mark out for delivery" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Pause moving banner" }).click();
  await page.getByRole("link", { name: "Track an order or get your receipt →" }).click();
  await page.getByLabel("Order number").fill("SPV-1001");
  await page.getByLabel("Phone number used").fill("08012345678");
  await page.getByRole("button", { name: "Track order" }).click();
  await expect(page.locator(".timeline li[aria-current]")).toHaveText("Packed");
});
