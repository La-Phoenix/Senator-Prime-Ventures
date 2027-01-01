import { expect, test } from "@playwright/test";

// Runs after admin.spec.ts, which leaves one published product with a photo and video.
test("showroom, category pick, product, WhatsApp, search and installability", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill("spv-dev-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  await page.goto("/admin/showroom");
  await page.getByLabel("Scene name").fill("Yard");
  await page.getByLabel(/^Scene photo/).setInputFiles("design/photos/car.jpg");
  await expect(page.getByRole("heading", { name: "Yard" })).toBeVisible();
  await page.getByRole("button", { name: /Tap to place/ }).click({ position: { x: 300, y: 300 } });
  await expect(page.getByLabel("Marked products")).toContainText("Quiet inverter generator");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Walk the showroom" })).toBeVisible();
  await page.screenshot({ path: "test-results/home.png", fullPage: true, animations: "disabled" });
  await page.getByRole("link", { name: "See Quiet inverter generator in Generators" }).click();
  await expect(page).toHaveURL(/\/c\/generators\?pick=quiet-inverter-generator/);
  await expect(page.locator(".card.picked")).toContainText("Your pick");
  await page.locator(".card.picked").click();

  await expect(page.getByRole("heading", { name: "Quiet inverter generator" })).toBeVisible();
  const wa = await page.getByRole("link", { name: "Chat on WhatsApp about this" }).getAttribute("href");
  expect(wa).toContain("https://wa.me/2348150768858?text=");
  expect(decodeURIComponent(wa!)).toContain("Quiet inverter generator (₦450,000)");
  expect(decodeURIComponent(wa!)).toContain("/p/quiet-inverter-generator");
  await page.getByRole("button", { name: "Play product video" }).click();
  await expect(page.locator("video")).toBeVisible();

  await page.goto("/search?q=inverter");
  await expect(page.locator(".card")).toHaveCount(1);
  await page.goto("/search?q=%25");
  await expect(page.locator(".card")).toHaveCount(0);
  expect((await page.goto("/c/nope"))!.status()).toBe(404);

  // Installable: each app has its own manifest, real icons, and a registered service worker.
  for (const [path, manifest, id] of [["/", "/manifest.webmanifest", "/"], ["/admin", "/admin.webmanifest", "/admin"]]) {
    await page.goto(path);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", manifest);
    const json = await (await page.request.get(manifest)).json();
    expect(json).toMatchObject({ id, start_url: id, display: "standalone" });
    for (const icon of json.icons) expect((await page.request.get(icon.src)).ok()).toBe(true);
  }
  await page.goto("/");
  expect(await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active)).toBe(true);
  await page.getByRole("button", { name: "Install our app" }).click();
  await expect(page.locator(".install-help")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/shop", "/c/generators", "/p/quiet-inverter-generator", "/search", "/admin/showroom"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
  await page.goto("/");
  await page.screenshot({ path: "test-results/home-phone.png" });
});
