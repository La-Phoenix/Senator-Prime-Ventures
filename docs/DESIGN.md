# Design

Prototype canvas (private): https://claude.ai/artifact/Bs4SD4V91toHRX5UpzaFMq

**Status: refined final design awaiting the user's sign-off.** It is the "Final design" page of the canvas; the first three directions are on "First round".

Final design: Maison's typography (Cormorant Garamond + Jost), search and category pills, shop-the-room, and a photographic hero that cycles through Furniture, Appliances, Automobiles and Stationery (6s, Ken Burns, progress tabs, pause button). Arched category tiles, rounded product cards with gold hover outline, floating mobile tab bar, WhatsApp button.

The user asked for real photography, never drawn or "dummy" objects. Placeholders are in `design/photos/` with credits in `design/CREDITS.md`. Admin must be able to choose the hero slides.

## Brand
Logo: `brand/logo-original.png` (gold monogram with crown on black). Use the real file; never redraw it. It needs black behind it, so on light surfaces it sits in a black tile or band. Ask the owner for a transparent or vector version.

## Colour tokens
| Token | Light (default) | Dark |
|---|---|---|
| bg | #F4EBDA (champagne ivory, with soft gold glows) | #08090B |
| bg2 | #EADCC0 | #111318 |
| surface | #FFFAF0 | #14161C |
| ink | #1A140C | #F5F2EA |
| muted | #625642 | #ABADB6 |
| line | rgba(158,113,38,.26) | rgba(233,185,102,.22) |
| gold (fills) | #D9A84E | #E9B966 |
| gold text | #7A4F06 | #E9B966 |
| button / text | #17120B / #F6D590 | #E9B966 / #101116 |

Light mode is warm ivory, not white. The user likes the dark theme as it is. Never use bright gold as text on a light background.

## Motion
Entrances 500 to 800ms with `cubic-bezier(.2,.8,.2,1)`; hover lift and image zoom; drawer slide; bag count bump; toast. Use transform and opacity only, honour `prefers-reduced-motion`, and never leave content hidden waiting for an animation. In the build, add View Transitions for list-to-product.

## Accessibility
Touch targets 44px or more, text contrast 4.5:1 or more, visible focus, real buttons and labelled inputs, mobile first with a bottom tab bar and sticky buy bar.

## Screens in the prototype
Store: home, category listing with filter and sort, product, bag, search, saved items, checkout, confirmation, order tracking, delivery and returns.
Admin: overview, orders, products with add form, categories, enquiries and inspections, delivery zones, discount codes, home page slides, settings.
