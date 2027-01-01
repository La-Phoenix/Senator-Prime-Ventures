# Senator Prime Ventures: product brief

## Business
An online store selling home appliances, furniture, stationery and possibly automobiles. Categories are created and configured by the admin, so nothing about them is hard-coded.

## Goals
- A very attractive, fluid, well-animated storefront that keeps visitors and makes buying easy.
- An admin that lets the business run the whole shop without a developer.
- Better than the earlier Soft Hour build (`/Users/user/soft-hour`), without becoming complex.

## Confirmed
Nigeria (prices in Naira), Paystack, WhatsApp **+234 815 076 8858** (`https://wa.me/2348150768858`).

## Assumption to confirm
Delivery zones (Lagos, Ogun, other states) come from the Soft Hour project.

## Core idea: each category has a selling mode
| Mode | For | Flow |
|---|---|---|
| Buy now | Appliances, furniture, stationery | Bag, checkout, pay |
| Book by the night | Shortlet apartments | Pick dates and pay; with no price, continue on WhatsApp |
| Reserve with deposit | Cars, large or unique items | Book inspection, pay deposit, item marked reserved |
| Enquiry only | Price on request, bulk orders | Enquiry form or WhatsApp |

A category also defines its own **attribute fields** (e.g. capacity and warranty for appliances; year and mileage for cars). Product forms, filters, spec lists and comparison are generated from those fields.

## Customer features (version 1)
- Home: hero, categories, new arrivals, featured collections or rooms (all editable by admin).
- Browse: category pages, search with suggestions, filters from category fields (multi-select), sort, load more.
- Product: gallery with zoom and optional video, variants, specs, delivery fee and total shown before checkout, stock state, WhatsApp ask, related items, sticky buy bar on mobile.
- Bag drawer, wishlist and compare (stored on the device).
- Guest checkout on one page; no account required. Delivery or pickup by area.
- Order tracking by order number and phone, linked from the top bar on every page, the mobile tab bar, the order confirmation, the receipt email and the footer. Email receipt.
- Themes: **light (default)**, dark, system. Choice is remembered.
- Installable like a mobile app: the store and the admin each install separately (`/manifest.webmanifest`, `/admin.webmanifest`). The service worker caches static files only.

### Showroom
One section on the home page that covers every category. It is made of scenes (photos) with tags on featured products. Tapping a tag opens that product's category with the product listed first and marked "Your pick".
Admin builds it: add or upload a scene photo, choose a product, tap where it appears; reorder, hide or remove scenes and tags. Only published products in visible categories show. Data: `showroom_scenes` (name, image, position, visible) and `showroom_tags` (scene, product, x%, y%).

### WhatsApp (as in Soft Hour)
Number 2348150768858. "Chat on WhatsApp about this" on every product page (pre-filled with product name, price and link), the floating button (same text on product pages), and "Order on WhatsApp" in the bag (pre-filled with the items and subtotal).

## Admin features (version 1)
- Sign-in for a single admin account. **No staff management** (user decision).
- Dashboard: sales, orders to pack, enquiries waiting, low stock.
- Categories: create, reorder, hide, set selling mode and attribute fields.
- Products: add, edit, draft or publish, photos (at least one, required), **optional video** (MP4/MOV/WebM, up to 60s and 50 MB, as in Soft Hour), variants, stock, bulk CSV import.
- Orders: status flow (New, Packed, Out for delivery, Delivered, Cancelled), payment status, printable receipt, WhatsApp message.
- Enquiries and inspections: list, status, notes.
- Delivery zones and fees, discount codes, homepage banners, store settings (contacts, policies).

## Later, not now
Customer accounts, published reviews, multi-vendor, financing or instalments, live chat, AR view.

## Open questions for the owner
Sign-off on the final design · email, address, socials · pay on delivery? · delivery areas and fees · returns, warranty and deposit refund policies · are cars really in scope at launch? · new, used or both · real product photos · domain · Paystack business account.

## Research notes (directional)
- Baymard: show a total-cost estimate near the buy button; offer account creation only after purchase; keep checkout to about 7 or 8 fields; allow multiple values within a filter; 3 or more thumbnails per list item. https://baymard.com/research-articles/current-state-ecommerce-product-page-ux · https://baymard.com/research-articles/current-state-of-checkout-ux · https://baymard.com/blog/product-listing-page-plp-ux
- Nigerian practitioner blogs (not survey data): WhatsApp and a recognised gateway build trust; views on pay on delivery differ. https://slatech.com.ng/blog/build-trust-nigerian-ecommerce-website
- Vehicle marketplaces: link an inspection report with its date to each listing. https://www.lowcode.agency/blog/how-to-build-a-vehicle-resale-marketplace

## Stays and receipts
- A stay has a video, photos, guest limit, optional nightly price and optional caution deposit. Call them "shortlets" or "stays", not "Airbnb" (that is another company's brand).
- Nights are held for 30 minutes during payment. Owner can close nights and link an Airbnb, Booking.com or Vrbo calendar.
- Receipts: on the order page, downloadable as a picture, shareable to WhatsApp, printable. Home page lists receipts opened on that device; others are found by order number and phone.
- Open: check-in and check-out times, house rules, cancellation and deposit refund terms.
