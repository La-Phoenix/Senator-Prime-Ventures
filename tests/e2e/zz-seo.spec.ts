import { expect, test } from "@playwright/test";

test("search engines get titles, canonicals, sitemap, robots and structured data", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Senator Prime Ventures");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\.png$/);
  expect((await request.get("/og.png")).ok()).toBe(true);
  const home = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(home["@graph"].map((g: { "@type": string }) => g["@type"])).toEqual(["WebSite", "Organization"]);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/p/quiet-inverter-generator");
  expect(sitemap).not.toMatch(/\/admin|\/order\/|\/checkout/);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("/sitemap.xml");

  await page.goto("/p/quiet-inverter-generator");
  await expect(page).toHaveTitle("Quiet inverter generator | Senator Prime Ventures");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/p\/quiet-inverter-generator$/);
  const product = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(product["@graph"][1]).toMatchObject({ "@type": "Product", offers: { price: 450000, priceCurrency: "NGN" } });

  await page.goto("/c/generators?sort=low");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/c\/generators$/);
  await page.goto("/search?q=a");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
