import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const photo = { name: "sofa.jpg", mimeType: "image/jpeg", buffer: readFileSync("design/photos/sofa.jpg") };

test("admin configures a category and publishes a product with a photo and video", async ({ page, request }) => {
  // Signed out: pages redirect and uploads are refused.
  await page.goto("/admin/products");
  await expect(page).toHaveURL(/\/admin\/login/);
  expect((await request.post("/api/admin/upload", { multipart: { file: photo } })).status()).toBe(401);

  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That password is not right.")).toBeVisible();
  await page.getByLabel("Password").fill("spv-dev-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  await page.getByRole("navigation").or(page.locator("aside")).first().getByRole("link", { name: "Categories" }).click();
  await page.getByLabel("Category name").fill("Generators");
  await page.getByRole("button", { name: "Add a field" }).click();
  await page.getByLabel("Field name").fill("Power (kVA)");
  await page.getByLabel("Type").selectOption("number");
  await page.getByLabel("Required").check();
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Category saved.")).toBeVisible();
  await expect(page.getByLabel("Your categories")).toContainText("Power (kVA)");

  await page.goto("/admin/products/new");
  await page.getByLabel(/^Category/).selectOption({ label: "Generators" });
  await page.getByLabel("Product name").fill("Quiet inverter generator");
  await page.getByLabel("Price (₦)").fill("450,000");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Add at least one photo before publishing.")).toBeVisible();

  await page.getByLabel("Add photos").setInputFiles(photo);
  await expect(page.getByAltText("Photo 1")).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Fill in “Power (kVA)” before publishing.")).toBeVisible();
  await page.getByLabel(/Power \(kVA\)/).fill("3.5");

  // A minimal file with an MP4 signature: enough to exercise upload and storage.
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(12 * 1024 * 1024)]);
  await page.getByLabel("Add a video").setInputFiles({ name: "clip.mp4", mimeType: "video/mp4", buffer: mp4 });
  await expect(page.getByRole("button", { name: "Remove video" })).toBeVisible();
  const src = await page.locator("video").getAttribute("src");
  const part = await page.request.get(src!, { headers: { range: "bytes=0-9" } });
  expect(part.status()).toBe(206);
  expect(part.headers()["content-range"]).toBe(`bytes 0-9/${mp4.length}`);

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Product saved.")).toBeVisible();
  const row = page.getByLabel("Your products");
  await expect(row).toContainText("Quiet inverter generator");
  await expect(row).toContainText("₦450,000");
  await expect(row).toContainText("Published");
  await expect(row).toContainText("Video");

  // A category with products cannot be deleted.
  await page.goto("/admin/categories");
  page.on("dialog", (d) => d.accept());
  await page.locator(".line", { hasText: "Generators" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("This category has 1 product.")).toBeVisible();

  // Theme is light by default, remembered after reload; phone width has no sideways scroll.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "dark" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "light" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/admin", "/admin/categories", "/admin/products", "/admin/products/new"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/products/new");
  await page.screenshot({ path: "test-results/product-form.png" });
  await page.goto("/admin/categories");
  await page.screenshot({ path: "test-results/categories.png" });
});
