import { devices, expect, test } from "@playwright/test";

const { defaultBrowserType: _, ...iphone } = devices["iPhone 13"];
test.use(iphone);

test("on a phone, admin content is on the first screen and the install card can be dismissed", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill("spv-dev-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  const card = page.getByRole("complementary", { name: "Install the admin app" });
  await expect(card).toContainText("Add to Home Screen");
  await card.getByRole("button", { name: "Not now" }).click();
  await expect(card).toHaveCount(0);

  for (const [path, heading] of [["/admin", "Overview"], ["/admin/orders", "Orders and bookings"], ["/admin/categories", "Categories"], ["/admin/products", "Products"], ["/admin/showroom", "Showroom"], ["/admin/delivery", "Delivery areas"]]) {
    await page.goto(path);
    const box = (await page.getByRole("heading", { level: 1, name: heading }).boundingBox())!;
    expect.soft(box.y, `${path} title should be near the top`).toBeLessThan(260);
    await expect.soft(page.locator('.side-nav [aria-current="page"]')).toBeInViewport();
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }

  await page.goto("/");
  const store = page.getByRole("complementary", { name: "Install our app" });
  await expect(store).toBeVisible();
  // The banner moves, can be paused, and leaves the header room to breathe.
  const run = page.locator(".ticker-run");
  const x = () => run.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
  const start = await x();
  await expect.poll(x).toBeLessThan(start);
  await page.getByRole("button", { name: "Pause moving banner" }).click();
  const held = await x();
  await page.waitForTimeout(400);
  expect(await x()).toBe(held);
  const banner = (await page.locator(".ticker").boundingBox())!, logo = (await page.locator(".hd .brand").boundingBox())!;
  expect(logo.y - (banner.y + banner.height)).toBeGreaterThanOrEqual(10);
  await page.getByRole("button", { name: "Play moving banner" }).click();
  const tabs = (await page.locator(".tabbar").boundingBox())!;
  await expect.poll(async () => { const b = (await store.boundingBox())!; return b.y + b.height; }).toBeLessThanOrEqual(tabs.y);
  expect((await store.boundingBox())!.height).toBeLessThan(140);
  await page.screenshot({ path: "test-results/m-home.png" });
  await page.goto("/admin/products");
  await page.screenshot({ path: "test-results/m-products.png" });
  await page.goto("/admin/orders");
  await page.screenshot({ path: "test-results/m-orders.png" });
  await page.goto("/");
  await store.getByRole("button", { name: "Not now" }).click();
  await page.reload();
  await page.waitForTimeout(3500);
  await expect(store).toHaveCount(0);

  // Tapping anywhere on a row opens its details; the row's own buttons still work.
  await page.goto("/admin/orders");
  const order = page.locator(".line.open").first();
  await order.locator(".muted").click({ force: true });
  await expect(page).toHaveURL(/\/admin\/orders\/SPV-\d+$/);
  await expect(page.getByRole("region", { name: "Customer" })).toContainText("Phone");
  await expect(page.getByRole("region", { name: "Items" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/m-order.png", fullPage: true });

  await page.goto("/admin/products");
  const product = page.locator(".line.open").first();
  await product.locator("img").click({ force: true });
  await expect(page).toHaveURL(/\/admin\/products\/\d+$/);
  await page.goto("/admin/products");
  await page.locator(".line.open").first().getByRole("button", { name: "Unpublish" }).click();
  await expect(page.locator(".line.open").first()).toContainText("Draft");
  await expect(page).toHaveURL(/\/admin\/products$/);
});
