# Senator Prime Ventures

Online store and admin. Next.js 16, TypeScript, Postgres (Drizzle), plain CSS. Rules: `CLAUDE.md`; product: `docs/BRIEF.md`.

## Run locally
```
createdb spv_dev          # once
cp .env.example .env      # works as is for development
npm install
npm run db:migrate && npm run db:seed
npm run db:seed:demo      # optional: sample products and showroom, local only
npm run dev               # http://localhost:3000/admin, dev password: spv-dev-password
```

## Payments
Put the Paystack test keys (`PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`) in `.env`. Add delivery areas in Admin → Delivery before checking out. Without a secret key, local development uses a demo payment page.

Paystack cannot send webhooks to localhost, so locally the order is confirmed when the buyer returns from payment. On the live site, set the webhook URL in Paystack to `https://<your domain>/api/paystack/webhook`.

## Checks
`npm test` · `npm run typecheck` · `npm run build` · `npm run e2e` (needs `createdb spv_test`; it erases that database each run)

## Deploy to Vercel
1. Create a Postgres database at Neon and copy its **pooled** connection string.
2. Import the repository in Vercel and add these environment variables before the first deploy:

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `SESSION_SECRET` | a long random string: `openssl rand -hex 32` |
| `ADMIN_PASSWORD_HASH` | `npm run admin:hash -- 'your password'`, the "For Vercel" value |
| `NEXT_PUBLIC_SITE_URL` | `https://<your domain>` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from Cloudinary |
| `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET` | test keys first, live keys when ready |

Do not set `ALLOW_MOCK_PAY` or `ALLOW_LOCAL_UPLOADS`. Vercel runs `vercel-build`, which applies the database migrations and then builds.

3. In Paystack, set the webhook URL to `https://<your domain>/api/paystack/webhook`.
4. In admin, add your categories (or run `DATABASE_URL='<neon url>' npm run db:seed` once for four starters), delivery areas and products. Nothing from your local database is copied across.

Create the database in **London** (`aws-eu-west-2`); `vercel.json` runs the app there too.

## Appear on Google
1. Set `NEXT_PUBLIC_SITE_URL` to the exact public address and redeploy (use your own domain once you have one).
2. In [Google Search Console](https://search.google.com/search-console), add a **URL prefix** property for that address and choose **HTML tag**. Put the tag's `content` value in `GOOGLE_SITE_VERIFICATION` on Vercel, redeploy, then press Verify.
3. Under Sitemaps, submit `sitemap.xml`. Under URL inspection, request indexing for the home page.
4. Link to the site from the business's Instagram, Facebook, TikTok and WhatsApp Business profile, and create a Google Business Profile.
