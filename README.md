# VESTIR HER — online store

*Wear the Mood. · Dress • Express • Be You.*

The e-commerce site for Vestir Her, a women's fashion boutique in Accra, Ghana, delivering nationwide. It's built as a full store: catalogue, cart, Paystack checkout (MTN MoMo, Telecel Cash, AT Money, cards), WhatsApp ordering, customer accounts and an admin dashboard the owner runs without touching code.

> **Status: Milestone 4 of 7 (admin dashboard).** Customers can browse, filter, search, fill a bag and keep a wishlist. The team can manage products, stock, categories, collections, coupons, delivery fees, the homepage banner, settings and roles from `/admin`, and work through orders and WhatsApp requests. Products are still **demo data** (flagged `isDemo`). Checkout and payments are not open yet; see [Roadmap](#roadmap).

## Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS 4, Framer Motion, Lucide icons |
| Fonts | Cormorant Garamond (headings), Inter (body and UI) via `next/font` |
| Database | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`), SQL CHECK constraints for stock and money |
| Auth | Better Auth (email + password, database sessions, role-based access) |
| Email | Resend (logs to the console in development when no key is set) |
| Validation | Zod 4 |
| Tests | Vitest + Testing Library (unit), Vitest against a real Postgres (integration), Playwright (end-to-end, desktop and mobile) |
| Planned | Paystack, Cloudinary, Vercel |

**Why Better Auth rather than Auth.js:** the brief allows "Auth.js or similar". Auth.js v5's email-and-password support is a bare credentials hook with no password hashing, reset flow or rate limiting, and it can't use database sessions with credentials. Better Auth provides all of these, stores sessions in our own Postgres (so signing someone out or changing their role takes effect immediately) and uses the Prisma schema we already have.

## Getting started

Needs Node.js 20.9 or newer.

Needs PostgreSQL 14 or newer (local, or a hosted one such as Neon or Supabase).

```bash
npm install
cp .env.example .env         # fill in DATABASE_URL and AUTH_SECRET at minimum
npm run db:migrate           # create the tables
npm run db:seed              # sizes, colours, categories, delivery zones, settings, demo products
npm run admin:create         # create the owner account (prompts, or use ADMIN_* env vars)
npm run dev                  # http://localhost:3000 — sign in, then open /admin
```

Set `SEED_DEMO_PRODUCTS=false` to seed everything except the demo products. The seed is safe to run again: it updates rather than duplicates.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests |
| `npm run test:integration` | Integration tests. Creates and drops a throwaway `vestir_her_test` database on the server in `DATABASE_URL` |
| `npm run test:e2e` | End-to-end tests in Chrome, desktop and phone sizes. Run `npm run build` first; it starts `npm start` itself and uses the seeded database in `DATABASE_URL`. It signs in as the dev accounts owner@example.test, staff@example.test and cust@example.test (see `tests/e2e/auth.setup.ts`), adds guest bags and `e2e-…@example.test` customers, and creates an `e2e-dress-…` product that it deletes (soft delete) again. Sign-in is rate limited in production builds, so a second run within a minute can fail with "Too many requests"; wait, or clear the `rateLimit` table in your local database |
| `npm run db:migrate` / `db:deploy` | Create a migration in development / apply migrations in production |
| `npm run db:seed` / `db:studio` | Seed reference data / browse the database |
| `npm run admin:create` | Create a team account, or change an existing account's role (signs them out) |

## Roles

| Permission | Staff | Admin | Owner |
| --- | :-: | :-: | :-: |
| Dashboard, view products and customers, update orders, manage WhatsApp requests, adjust stock, moderate reviews | ✓ | ✓ | ✓ |
| Create and edit products, categories, promotions, content and delivery fees | | ✓ | ✓ |
| Refunds, customers' contact details | | ✓ | ✓ |
| Store settings (WhatsApp number, payment channels), team members | | | ✓ |

Customers can't reach `/admin`. New sign-ups are always customers, whatever the request says; only `npm run admin:create` or the owner can promote someone. The full map is in `src/lib/auth/permissions.ts`, and every server action checks it, not just the page.

## Data rules

- **Money** is stored as whole pesewas (GH₵450.00 = `45000`) so there are no rounding errors. Database constraints enforce positive prices, a sale price below the price, and order totals that add up.
- **Stock** lives on each size-and-colour variant (`stockOnHand`, `stockReserved`). The database refuses negative stock or reserving more than is on hand, so two customers can't buy the last dress. Every change is recorded in `InventoryTransaction`.
- **Orders** copy the product name, size, colour and price at the time of purchase, so later edits don't rewrite history.
- **WhatsApp requests** start as `LINK_OPENED`. Opening a WhatsApp link does not mean a message was sent; staff move the request on after they actually talk to the customer.

## Brand system

The design tokens are in `src/app/globals.css` (`@theme`) and work as Tailwind classes such as `bg-burgundy` and `text-gold`.

| Token | Hex | Use |
| --- | --- | --- |
| `burgundy` | `#6F102B` | Brand, primary buttons, highlights |
| `wine` | `#4B1022` | Announcement bar, footer, deep panels |
| `gold` | `#C6A15B` | Sparing premium accents |
| `ivory` | `#FFF9F0` | Main background |
| `beige` | `#EDE2D3` | Secondary background |
| `charcoal` | `#242124` | Text |

Rules: burgundy is for action, gold is for accents only, square buttons with uppercase tracked labels, and serif headings over sans-serif body text.

## Project structure

```
src/
  app/
    (store)/        storefront routes; layout = announcement bar, header, footer, WhatsApp button
    layout.tsx      fonts, global metadata
    not-found.tsx   branded 404
  actions/          server actions (newsletter)
  components/
    layout/         logo, announcement bar, footer, floating WhatsApp button
    navigation/     sticky header, desktop mega-menu, mobile drawer, search overlay
    homepage/       hero, categories, product rails, brand story, collections, reviews, Instagram, newsletter
    products/       product card, wishlist button
    shared/         buttons, containers, headings, reveal animation, placeholder dress artwork
  config/site.ts    brand constants, navigation, payment methods
  lib/              utilities (GHS formatting, WhatsApp links), demo content
tests/unit/         Vitest tests
```

## Demo content: replace before launch

- `public/images/demo/blush-ruched-midi.jpg` is the owner's own product photo.
- Every other product uses a placeholder illustration labelled **"Illustration · photo coming soon"**. No stock or third-party photos are used.
- There are no customer reviews. The reviews section shows an honest empty state until verified buyers leave reviews.
- The demo products are a database seed (`isDemo = true`). The owner replaces them in **Admin → Products** (add real products, then delete the demo ones), or runs the seed with `SEED_DEMO_PRODUCTS=false`.
- **Delivery fees are placeholders** (Accra central GH₵35 standard / GH₵60 express, Greater Accra outer GH₵50, Ashanti & Central GH₵70, rest of Ghana GH₵90, free standard delivery over GH₵1,500). The owner must confirm real fees before launch.

## Roadmap

| Milestone | Scope | Status |
| --- | --- | --- |
| 1. Design foundation | Stack, design tokens, layouts, navigation, homepage | ✅ Done |
| 2. Database & backend | PostgreSQL, Prisma schema and migrations, Better Auth, roles, validation | ✅ Done |
| 3. Storefront | Shop, filters, search, product pages, variants, cart, wishlist | ✅ Done |
| 4. Admin dashboard | Products, inventory, orders, WhatsApp requests, customers, settings, Cloudinary | ✅ Done |
| 5. Checkout & integrations | Paystack + verified webhooks, WhatsApp ordering, delivery zones, email, tracking | Next |
| 6. Content, SEO & analytics | Real products, policies, sitemap, structured data, GA/Meta Pixel with consent | |
| 7. Testing & deployment | Playwright suite, Vercel staging and production, launch checklist | |

## Storefront notes

- **Filters live in the URL** (`/shop?size=m&colour=black&sort=price-asc`), so results can be shared and bookmarked. Size, colour and "in stock" apply to the same variant: "size M in black, in stock" only matches if that exact combination is available.
- **The bag is stored in the database**, for guests through a random httpOnly cookie and for customers on their account. A guest's bag merges into their account when they sign in. The browser only sends a variant id and a quantity: prices, names and stock always come from the database, and every bag view re-checks stock and flags anything that has sold out.
- **A bag does not hold stock.** Stock is reserved atomically when an order is placed (Milestone 5).
- **The wishlist** works for guests in the browser. When signed in, it is saved to the account and appears on every device. Signing out clears it from that browser.
- **Exact stock counts are only shown when low** ("Only 2 left"), so competitors can't read stock levels.

## Admin dashboard

Sign in with a team account and open `/admin`. The sidebar only shows what your role can use, and every page and action checks the permission again on the server.

| Section | What it does |
| --- | --- |
| Dashboard | Paid sales and orders in the last 30 days, orders to fulfil, WhatsApp follow-ups, low stock, reviews waiting |
| Orders | Search and filter; order detail with items, delivery address, payments and timeline. Staff move an order through the allowed steps (paid → being prepared → ready → out for delivery → delivered), add tracking, email the customer and keep a staff note. **"Paid" can never be set by hand.** An unpaid order can be cancelled, which puts its held stock back on sale exactly once |
| WhatsApp requests | Every "Order via WhatsApp" tap. They start as *Link opened (not confirmed)*; staff move them on only after they see the message in WhatsApp, and fill in the customer's name, phone and notes |
| Customers | Accounts, orders and a staff note. Staff see emails partly hidden; admins and the owner see full contact details and saved addresses |
| Products | Create and edit products: details, prices in cedis, sale price, status (draft / active / archived), highlights, categories, collections, search-engine text, and a grid of sizes and colours with their own SKU, optional own price and opening stock. Photos upload to Cloudinary, with alt text, colour, order and removal. Deleting is a soft delete: the product leaves the shop and customers' bags, and past orders keep their copy |
| Inventory | Stock for every size/colour, lowest first, with a low-stock filter. Changes are recorded as *received*, *customer return*, *removed* (reason required) or *counted*, each written to the stock ledger with who made it. Stock on hand can't go below what's held for unpaid orders |
| Categories, Collections, Colours | Names, web addresses, photos, homepage placement, collection dates and products |
| Reviews | Publish, hide or return reviews to waiting |
| Coupons | Percentage or fixed-amount codes with dates, minimum spend, caps and usage limits. Once a coupon has been used, its code, type and value are locked |
| Delivery fees | Zones (regions plus optional towns, with priority for overlaps) and a fee, free-over amount and delivery days for each delivery method |
| Homepage banner | Hero photo, heading, text and buttons |
| Settings *(owner)* | Business details, WhatsApp number and greeting, social links, announcement bar, payment methods offered, stock-hold time, default low-stock level |
| Team, Activity log *(owner)* | Change someone's role (they are signed out at once; you can't change your own role or remove the last owner) and read the log of every admin change |

Prices are typed in cedis and stored in pesewas. Product, category, banner and settings changes refresh the cached shop pages immediately.

**Photo uploads** go from the browser straight to Cloudinary with a short-lived signature made on the server, so the API secret never reaches the browser. Uploads are limited to the `vestir-her/` folder and the server only accepts images from the store's own Cloudinary account. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`; until then the upload buttons are replaced by a notice, and categories and the banner can use images already in `public/images`.

## Known limitations (Milestone 4)

- **Cloudinary uploads have not been tested against a real Cloudinary account**, because no keys were available. The signing code is unit tested against Cloudinary's published signature example; the upload itself needs checking once keys are added.
- **Customer emails about order updates have not been sent for real.** In development without `RESEND_API_KEY` they are printed to the server console (and the timeline shows "customer emailed"); in production without the key, the status still changes and staff are told the email could not be sent.
- No orders exist yet, because checkout opens in Milestone 5. The order screens were tested with orders created directly in the test database. Refunds, cancelling paid orders and turning a WhatsApp request into an order also come with payments in Milestone 5.
- Coupons and delivery fees can be managed but are not applied anywhere until checkout (Milestone 5).
- A variant's size and colour can't be changed after it's created (untick it and add a new one), so stock history stays tied to the right item.
- There is no CSV export yet.

## Earlier notes (Milestone 3)

- Checkout is not open: the bag shows a disabled "Checkout opening soon" button. Paystack, WhatsApp ordering and delivery fees arrive in Milestone 5.
- "Ask about this dress on WhatsApp" opens a chat with a pre-filled message. Recording these as WhatsApp order requests for staff to follow up comes with Milestone 5.
- Product pages are cached for up to an hour, so a stock figure on the page can briefly lag behind; the bag always checks live stock. Admin stock and product changes refresh the cache immediately.
- Unknown product, category and collection addresses show the "Page not found" page with a `noindex` tag but an HTTP 200 status. This is how Next.js streams pages with Cache Components; returning a true 404 would need a database check on every request in `src/proxy.ts`, which is a Milestone 6 (SEO) decision.
- Reviews show only approved reviews and there are none yet. Writing a review (for verified buyers) comes with orders in Milestone 5.
- About, Contact, FAQ, delivery, returns and legal pages still show the 404 page until Milestone 6.
- Emails are printed to the server console until `RESEND_API_KEY` is set.
