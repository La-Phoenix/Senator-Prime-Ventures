import { expect, test } from "@playwright/test";
import path from "node:path";

test("stay: admin lists it without and with a price, guest books and gets a receipt", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill("spv-dev-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  await page.goto("/admin/categories");
  await page.getByLabel("Category name").fill("Shortlets");
  await page.getByLabel("How it sells").selectOption("stay");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Category saved.")).toBeVisible();

  await page.goto("/admin/products/new");
  await page.getByLabel(/^Category/).selectOption({ label: "Shortlets" });
  await page.getByLabel("Name of the place").fill("Garden flat");
  await page.getByLabel("Add photos").setInputFiles(path.resolve("design/photos/room.jpg"));
  await expect(page.getByAltText("Photo 1")).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Product saved.")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/p/garden-flat");
  await expect(page.locator(".book")).toContainText("Price on request");
  await page.getByRole("button", { name: "Next month" }).click();
  const days = page.locator(".cal-grid button");
  await days.nth(9).click();
  await days.nth(12).click();
  await expect(page.getByText("3 nights, 2 guests.")).toBeVisible();
  await page.getByLabel("Full name").fill("Asking Guest");
  await page.getByLabel("Phone number").fill("08087654321");
  await page.getByRole("button", { name: "Send booking request" }).click();
  await expect(page.getByRole("heading", { name: "Request received" })).toBeVisible();
  const requestUrl = page.url();
  expect(decodeURIComponent((await page.getByRole("link", { name: "Send on WhatsApp" }).getAttribute("href"))!)).toContain("booking request SPV-");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/orders");
  await page.getByRole("button", { name: "Confirm and close these nights" }).click();
  await expect(page.getByText("Those nights are now closed.")).toBeVisible();
  await page.getByRole("button", { name: "Mark checked in" }).click();
  await expect(page.getByRole("button", { name: "Mark checked out" })).toBeVisible();
  await page.goto(requestUrl);
  await expect(page.getByRole("heading", { name: "Your dates are confirmed" })).toBeVisible();
  await page.goto("/p/garden-flat");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(days.nth(10)).toHaveAccessibleName(/booked/);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/products");
  await page.locator(".line", { hasText: "Garden flat" }).getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Price per night").fill("100,000");
  await page.getByLabel("Caution deposit").fill("50,000");
  await page.getByRole("button", { name: "Save and keep published" }).click();
  await expect(page.getByText("Product saved.")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/p/garden-flat");
  await page.getByRole("button", { name: "Next month" }).click();
  await days.nth(19).click();
  await days.nth(22).click();
  await page.getByRole("button", { name: "Book these nights" }).click();
  await page.getByLabel("Full name").fill("Test Guest");
  await page.getByLabel("Phone number").fill("08012345678");
  await page.getByLabel("Email for your receipt").fill("guest@example.com");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Pay with Paystack" }).click();
  await page.getByRole("button", { name: "Complete demo payment" }).click();
  await expect(page.getByRole("heading", { name: "You are booked" })).toBeVisible();
  const receipt = page.getByRole("article", { name: /^Receipt/ });
  await expect(receipt).toContainText("₦350,000");
  await expect(receipt).toContainText("3 nights, 2 guests");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download receipt" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^receipt-SPV-\d+\.png$/);
  await file.saveAs("test-results/receipt.png");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Stay with us" })).toBeVisible();
  await expect(page.locator("#receipts").getByRole("link", { name: "View receipt" }).first()).toBeVisible();

  await page.goto("/p/garden-flat");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(days.nth(20)).toHaveAccessibleName(/booked/);
});
