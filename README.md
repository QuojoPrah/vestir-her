# VESTIR HER — online store

*Wear the Mood. · Dress • Express • Be You.*

The e-commerce site for Vestir Her, a women's fashion boutique in Accra, Ghana, delivering nationwide. It's built as a full store: catalogue, cart, Paystack checkout (MTN MoMo, Telecel Cash, AT Money, cards), WhatsApp ordering, customer accounts and an admin dashboard the owner runs without touching code.

> **Status: Milestone 2 of 7 (database and backend).** The homepage now reads from PostgreSQL. Accounts, roles, the admin sign-in gate and newsletter double opt-in work. Products are **demo data** seeded from `src/lib/demo-content.ts` (flagged `isDemo`). There's no shop page, checkout or admin editing yet; see [Roadmap](#roadmap).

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
| Tests | Vitest + Testing Library (unit), Vitest against a real Postgres (integration), Playwright (end-to-end, from Milestone 3) |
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
- The demo products are a database seed (`isDemo = true`). The owner replaces them through the admin dashboard (Milestone 4), or runs the seed with `SEED_DEMO_PRODUCTS=false`.
- **Delivery fees are placeholders** (Accra central GH₵35 standard / GH₵60 express, Greater Accra outer GH₵50, Ashanti & Central GH₵70, rest of Ghana GH₵90, free standard delivery over GH₵1,500). The owner must confirm real fees before launch.

## Roadmap

| Milestone | Scope | Status |
| --- | --- | --- |
| 1. Design foundation | Stack, design tokens, layouts, navigation, homepage | ✅ Done |
| 2. Database & backend | PostgreSQL, Prisma schema and migrations, Better Auth, roles, validation | ✅ Done |
| 3. Storefront | Shop, filters, search, product pages, variants, cart, wishlist | Next |
| 4. Admin dashboard | Products, inventory, orders, WhatsApp requests, customers, settings, Cloudinary | |
| 5. Checkout & integrations | Paystack + verified webhooks, WhatsApp ordering, delivery zones, email, tracking | |
| 6. Content, SEO & analytics | Real products, policies, sitemap, structured data, GA/Meta Pixel with consent | |
| 7. Testing & deployment | Playwright suite, Vercel staging and production, launch checklist | |

## Known limitations (Milestone 2)

- Links to the shop, product, category, cart and info pages show the branded 404 until Milestone 3.
- The account page shows orders, addresses and wishlist as "coming soon". The wishlist heart still saves to the visitor's browser.
- The admin dashboard shows live figures only. Editing products, orders and settings arrives in Milestone 4.
- Emails are printed to the server console until `RESEND_API_KEY` is set. In production the app refuses to send without it.
- The WhatsApp number is stored in the database settings (`StoreSettings`). Until the settings screen exists, the seed copies `WHATSAPP_BUSINESS_NUMBER` into it.
