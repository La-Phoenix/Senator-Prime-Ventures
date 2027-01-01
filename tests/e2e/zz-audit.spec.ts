import { expect, test, type Page } from "@playwright/test";

// Runs last, on the data the other specs created. Soft assertions: one run reports every failure.
test.setTimeout(240_000);

const signIn = async (page: Page) => {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill("spv-dev-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
};
const row = (page: Page, text: string) => page.locator(".line", { hasText: text });

test("admin: edit, reorder, hide and delete everything; orders; sign out", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await signIn(page);

  await page.goto("/admin/categories");
  await page.getByLabel("Category name").fill("Temporary");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Category saved.")).toBeVisible();
  const names = () => page.getByLabel("Your categories").locator("strong").allInnerTexts();
  await page.getByRole("button", { name: "Move Temporary up" }).click();
  await expect.poll(async () => (await names()).at(-2)).toBe("Temporary");
  await page.getByRole("button", { name: "Move Temporary down" }).click();
  await expect.poll(async () => (await names()).at(-1)).toBe("Temporary");
  await row(page, "Temporary").getByRole("button", { name: "Hide" }).click();
  await expect(row(page, "Temporary")).toContainText("Hidden");
  expect((await page.request.get("/c/temporary")).status()).toBe(404);
  await row(page, "Temporary").getByRole("button", { name: "Show" }).click();
  await expect(row(page, "Temporary")).not.toContainText("Hidden");
  await row(page, "Temporary").getByRole("link", { name: "Edit" }).click();
  await expect(page.getByRole("heading", { name: "Edit Temporary" })).toBeVisible();
  await page.getByLabel("Category name").fill("Renamed");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(row(page, "Renamed")).toBeVisible();
  await row(page, "Renamed").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Category deleted.")).toBeVisible();

  // Product: draft without a photo, refused publish, edit, unpublish, publish, delete.
  await page.goto("/admin/products/new");
  await page.getByLabel(/^Category/).selectOption({ label: "Furniture" });
  await page.getByLabel("Product name").fill("Audit stool");
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(row(page, "Audit stool")).toContainText("Draft");
  await row(page, "Audit stool").getByRole("button", { name: "Publish" }).click();
  await expect.soft(page.getByText(/Add at least one photo|Enter a price/)).toBeVisible();
  await row(page, "Audit stool").getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Price (₦)").fill("25,000");
  await page.getByLabel("Quantity").fill("3");
  await page.getByLabel("Add photos").setInputFiles(["design/photos/chair.jpg", "design/photos/lamp.jpg"]);
  await expect(page.getByAltText("Photo 2")).toBeVisible();
  const second = await page.getByAltText("Photo 2").getAttribute("src");
  await page.getByRole("button", { name: "Make cover" }).click();
  await expect(page.getByAltText("Photo 1")).toHaveAttribute("src", second!);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(row(page, "Audit stool")).toContainText("Published");
  await row(page, "Audit stool").getByRole("button", { name: "Unpublish" }).click();
  await expect(row(page, "Audit stool")).toContainText("Draft");
  expect((await page.request.get("/p/audit-stool")).status()).toBe(404);
  await row(page, "Audit stool").getByRole("button", { name: "Publish" }).click();
  await expect(row(page, "Audit stool")).toContainText("Published");

  // Uploads reject files that are not really pictures.
  const bad = await page.request.post("/api/admin/upload", { multipart: { file: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<script>alert(1)</script>") } } });
  expect.soft(bad.status()).toBe(400);

  // Delivery areas.
  await page.goto("/admin/delivery");
  await page.getByLabel("New area name").fill("Ogun");
  await page.getByLabel("New area fee").fill("6000");
  await page.getByRole("button", { name: "Add area" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByLabel("New area name").fill("Ogun");
  await page.getByLabel("New area fee").fill("1");
  await page.getByRole("button", { name: "Add area" }).click();
  await expect.soft(page.getByText("There is already an area with that name.")).toBeVisible();
  const ogun = page.locator(".line").filter({ has: page.locator('input[value="Ogun"]') });
  await ogun.getByLabel("Fee (₦)").fill("6500");
  await ogun.getByRole("button", { name: "Save" }).click();
  await expect(ogun.getByLabel("Fee (₦)")).toHaveValue("6500");
  await ogun.getByRole("button", { name: "Switch off" }).click();
  await expect(ogun.getByRole("button", { name: "Switch on" })).toBeVisible();
  await ogun.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Area deleted.")).toBeVisible();

  // Showroom: second scene, place by position, remove mark, hide, delete.
  await page.goto("/admin/showroom");
  await page.getByLabel("Scene name").fill("Audit room");
  await page.getByLabel(/^Scene photo/).setInputFiles("design/photos/room.jpg");
  await expect(page.getByRole("heading", { name: "Audit room" })).toBeVisible();
  await page.getByLabel("Product to place").selectOption({ label: "Audit stool" });
  await page.getByRole("button", { name: "Place by position" }).click();
  await expect(page.getByLabel("Marked products")).toContainText("Audit stool");
  await page.getByLabel("Marked products").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByLabel("Marked products")).toContainText("Nothing marked yet.");
  await page.goto("/admin/showroom");
  await row(page, "Audit room").getByRole("button", { name: "Hide" }).click();
  await expect(row(page, "Audit room")).toContainText("Hidden");
  await row(page, "Audit room").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Scene deleted.")).toBeVisible();

  // Closed nights.
  await page.goto("/admin/products");
  await row(page, "Garden flat").getByRole("link", { name: "Edit" }).click();
  const calendar = page.getByRole("region", { name: "Calendar" });
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  await calendar.getByLabel("Closed from").fill(day(200));
  await calendar.getByLabel("Open again on").fill(day(203));
  await calendar.getByRole("button", { name: "Close these nights" }).click();
  await expect(page.getByText("Nights closed.")).toBeVisible();
  // The host shown is fixed at build time; test the path on this server.
  const shown = new URL(await calendar.getByLabel(/Paste this link/).inputValue());
  const ics = shown.pathname + shown.search;
  const feed = await page.request.get(ics);
  expect(await feed.text()).toContain("BEGIN:VEVENT");
  expect((await page.request.get(ics.replace(/k=.*/, "k=wrong"))).status()).toBe(404);
  await calendar.getByRole("button", { name: "Open again" }).click();
  await expect(page.getByText("Nights open again.")).toBeVisible();
  await page.getByLabel("Airbnb calendar link").fill("https://evil.example.com/a.ics");
  await page.getByRole("button", { name: "Save and keep published" }).click();
  await expect.soft(page.getByText("Use the calendar link from Airbnb")).toBeVisible();

  // Order filters and cancelling.
  await page.goto("/admin/orders");
  for (const name of ["New", "Packed", "Out for delivery", "Delivered", "Cancelled", "All"]) {
    await page.getByRole("navigation", { name: "Filter by status" }).getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { name: "Orders and bookings" })).toBeVisible();
  }
  const cancel = page.getByRole("button", { name: "Cancel" });
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await expect(cancel.first()).toBeVisible();
  const before = await cancel.count();
  await cancel.first().click();
  await expect(cancel).toHaveCount(before - 1);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.goto("/admin/orders");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("store: home, sorting, bag, pickup checkout, receipts, tracking, webhook", async ({ page, request, context }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pause slideshow" }).click();
  await page.locator(".progress button").nth(2).click();
  await expect(page.locator(".hero-text h1")).toContainText("Inspect it");
  await page.locator(".hero-text").getByRole("link", { name: "Shop automobiles" }).click();
  await expect(page).toHaveURL(/\/c\/automobiles/);
  await expect(page.getByText("Nothing here yet.")).toBeVisible();

  await page.goto("/shop");
  await page.getByRole("link", { name: "Price: low to high" }).click();
  await expect(page).toHaveURL(/sort=low/);
  await expect(page.locator(".card").first()).toContainText("Audit stool");
  await page.getByRole("link", { name: "Price: high to low" }).click();
  await expect(page.locator(".card").first()).not.toContainText("Audit stool");
  await page.getByRole("textbox", { name: "Search the store" }).fill("stool");
  await page.getByRole("button", { name: "Search", exact: true }).first().click();
  await expect(page.locator(".card")).toHaveCount(1);

  // Bag: add, raise to the stock limit, lower, remove.
  await page.goto("/p/audit-stool");
  await page.getByRole("button", { name: "Add to bag" }).first().click();
  const bag = page.getByRole("dialog", { name: "Your bag" });
  await bag.getByRole("button", { name: "One more Audit stool" }).click();
  await bag.getByRole("button", { name: "One more Audit stool" }).click();
  await expect(bag.getByRole("button", { name: "One more Audit stool" })).toBeDisabled();
  await expect(bag).toContainText("₦75,000");
  await bag.getByRole("button", { name: "One fewer Audit stool" }).click();
  await bag.getByRole("button", { name: "One fewer Audit stool" }).click();
  await bag.getByRole("button", { name: "One fewer Audit stool" }).click();
  await expect(bag).toContainText("Your bag is empty.");
  await bag.getByRole("button", { name: "Close", exact: true }).click();
  await page.goto("/checkout");
  await expect(page.getByText("Your bag is empty.")).toBeVisible();

  await page.goto("/p/audit-stool");
  await page.getByRole("button", { name: "Add to bag" }).first().click();
  await page.getByRole("link", { name: "Checkout" }).click();
  await page.getByLabel("Pickup").check();
  await page.getByLabel("Full name").fill("Pickup Shopper");
  await page.getByLabel("Phone number").fill("08111111111");
  await page.getByLabel("Email for your receipt").fill("pickup@example.com");
  await page.getByRole("button", { name: "Pay with Paystack" }).click();
  await page.getByRole("button", { name: "Complete demo payment" }).click();
  const receipt = page.getByRole("article", { name: /^Receipt SPV-/ });
  await expect(receipt).toContainText("₦25,000");
  await expect(receipt).toContainText("Pickup");
  const no = (await receipt.getByRole("heading").innerText()).trim();
  await expect(page.getByRole("button", { name: "Bag", exact: true }).first()).toBeVisible(); // emptied, so no count

  await page.evaluate(() => { (window as never as { printed: number }).printed = 0; window.print = () => { (window as never as { printed: number }).printed++; }; });
  await page.getByRole("button", { name: "Print or save as PDF" }).click();
  expect(await page.evaluate(() => (window as never as { printed: number }).printed)).toBe(1);
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "ok" }));
  await expect(page.getByRole("button", { name: "Send to WhatsApp" })).toBeEnabled();
  const popup = context.waitForEvent("page");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Send to WhatsApp" }).click();
  expect((await download).suggestedFilename()).toBe(`receipt-${no}.png`);
  expect(decodeURIComponent((await popup).url())).toContain(`receipt ${no}`);

  // Tracking: wrong phone says so; right phone gives the receipt back.
  await page.goto("/track");
  await page.getByLabel("Order number").fill(no);
  await page.getByLabel("Phone number used").fill("08099999999");
  await page.getByRole("button", { name: "Track order" }).click();
  await expect(page.getByText("We could not find an order")).toBeVisible();
  await page.getByLabel("Phone number used").fill("08111111111");
  await page.getByRole("button", { name: "Track order" }).click();
  await page.getByRole("link", { name: "View receipt" }).click();
  await expect(receipt).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Remove from this device" }).click();
  await expect(page.locator("#receipts").getByRole("link", { name: "View receipt" })).toHaveCount(0);

  // Theme on the store, then the quiet corners.
  await page.getByRole("button", { name: "dark" }).first().click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "system" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "system");
  await page.getByRole("button", { name: "light" }).first().click();
  expect((await page.goto("/definitely-not-here"))!.status()).toBe(404);
  await page.goto("/offline");
  await expect(page.locator("body")).toContainText(/offline/i);

  const webhook = await request.post("/api/paystack/webhook", { data: { event: "charge.success" } });
  expect([401, 404]).toContain(webhook.status());
  expect((await request.get("/uploads/..%2f..%2f.env")).status()).toBe(404);
  expect((await request.get("/")).headers()["x-frame-options"]).toBe("DENY");
});

test("crawl: every page and link, desktop and phone, light and dark", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`${page.url()} script error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/status of 404|DEMUXER|MEDIA_ERR/.test(m.text())) problems.push(`${page.url()} console: ${m.text().slice(0, 200)}`); });
  await signIn(page);

  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => localStorage.setItem("spv-theme", t), theme);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const seen = new Set<string>(), queue = ["/", "/admin", "/checkout", "/track", "/search?q=a"];
      while (queue.length && seen.size < 60) {
        const path = queue.shift()!;
        if (seen.has(path)) continue;
        seen.add(path);
        const res = await page.goto(path);
        if (!res || res.status() >= 400) { problems.push(`${path} returned ${res?.status()}`); continue; }
        await page.waitForLoadState("load");
        const found = await page.evaluate(async () => {
          const broken: string[] = [];
          for (const img of document.images) { img.loading = "eager"; await img.decode().catch(() => broken.push(img.src)); }
          return {
            broken, wide: document.documentElement.scrollWidth - innerWidth,
            links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")!).filter((h) => h.startsWith("/") && !h.startsWith("//")),
          };
        });
        if (found.broken.length) problems.push(`${path} broken images: ${found.broken.join(", ")}`);
        if (found.wide > 0) problems.push(`${path} at ${width}px scrolls sideways by ${found.wide}px`);
        for (const link of found.links) queue.push(link.split("#")[0] || "/");
      }
      console.log(`crawled ${seen.size} pages at ${width}px ${theme}`);
    }
  }
  expect([...new Set(problems)]).toEqual([]);
});
