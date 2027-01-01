# Senator Prime Ventures: agent instructions

Read this first. Product detail: `docs/BRIEF.md`. Look and motion: `docs/DESIGN.md`. Read them when a task needs them.

## What we are building
A multi-category online store (appliances, furniture, stationery, automobiles) with an admin, in one Next.js repo.

## Status
Built: admin sign-in, categories, products (photos and optional video), showroom builder; public store home, showroom, category, product, search and WhatsApp; installable apps for store and admin; bag, guest checkout with Paystack, orders, delivery areas and order tracking; stays (selling mode "stay": booking calendar, manual closed nights, Airbnb iCal sync); receipts (image, WhatsApp share, print); optional price ("on request") outside Buy now; SEO (metadata, sitemap, robots, structured data).
Next, in order: reservations and enquiries; emailed receipts; home page slides and settings in admin; saved items; polish and audit.
Not yet confirmed: a completed Paystack test payment (their page blocks automated browsers) the `whsec_` webhook signature format, and calendar sync against a real Airbnb link.
The approved prototype is the visual reference (see `docs/DESIGN.md`). Only show menu items and buttons that work.

## Non-negotiable rules
1. Categories, their selling mode and attribute fields are data managed in admin. Never hard-code a category.
2. Guest checkout. No customer account is ever required.
3. Payments are Paystack: read the current Paystack docs before writing payment code. Verify server-side, confirm orders from the signed webhook, make it idempotent. Money is integer kobo. Secrets only in server env vars.
4. One admin account, no staff management. Every admin page and API route checks the session on the server.
5. Light theme is the default; dark and system are offered and remembered.
6. A product cannot be published without an image. Validate on the server.
7. Honest content: no invented reviews, stock counts, discounts or policies. Use placeholders and ask.
8. Performance on a mid-range phone: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1.

## Architecture (proposed defaults)
- Next.js App Router, TypeScript, plain CSS with tokens. No heavy UI or animation libraries without a one-line reason.
- Postgres (Neon) with Drizzle; product attributes in JSONB so admin-defined fields can be filtered.
- Cloudinary for media, Resend for email, Vercel for hosting.
- Payment code behind one small interface so the provider can change.
- Server Components by default.

The installed Next.js may differ from what you remember: read `node_modules/next/dist/docs/` before writing code.

## How to work
- Senior-engineer standard. Plan briefly, then build vertical slices: scaffold and tokens, categories and products in admin, storefront browse, product and bag, checkout and payment, orders, reserve and enquiry, polish and audit.
- Reuse before creating. Targeted edits. Keep replies short: what changed, what to check, what is next.
- Before each handoff: typecheck, tests, production build, browser test on desktop and mobile.
- Commit only when asked.

## Reference
`/Users/user/soft-hour` is an earlier, smaller store by the same user. Borrow ideas and patterns (cart, Paystack, admin auth, receipts, tests); do not copy its brand. Do not modify it.
