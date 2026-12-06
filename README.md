# VESTIR HER — online store

*Wear the Mood. · Dress • Express • Be You.*

The e-commerce site for Vestir Her, a women's fashion boutique in Accra, Ghana, delivering nationwide. It's built as a full store: catalogue, cart, Paystack checkout (MTN MoMo, Telecel Cash, AT Money, cards), WhatsApp ordering, customer accounts and an admin dashboard the owner runs without touching code.

> **Status: Milestone 1 of 7 (design foundation).** The homepage, design system and navigation are built. Products are **demo data** in `src/lib/demo-content.ts`. There's no database, checkout or admin yet; see [Roadmap](#roadmap).

## Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS 4, Framer Motion, Lucide icons |
| Fonts | Cormorant Garamond (headings), Inter (body and UI) via `next/font` |
| Validation | Zod 4 |
| Tests | Vitest + Testing Library (unit), Playwright (end-to-end, from Milestone 3) |
| Planned | PostgreSQL + Prisma, Auth.js, Paystack, Cloudinary, Resend, Vercel |

## Getting started

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # every value is optional in Milestone 1
npm run dev                  # http://localhost:3000
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests |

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
- From Milestone 2 the demo products become a database seed, and the owner replaces them through the admin dashboard.

## Roadmap

| Milestone | Scope | Status |
| --- | --- | --- |
| 1. Design foundation | Stack, design tokens, layouts, navigation, homepage | ✅ Done |
| 2. Database & backend | PostgreSQL, Prisma schema and migrations, Auth.js, roles, validation | Next |
| 3. Storefront | Shop, filters, search, product pages, variants, cart, wishlist | |
| 4. Admin dashboard | Products, inventory, orders, WhatsApp requests, customers, settings, Cloudinary | |
| 5. Checkout & integrations | Paystack + verified webhooks, WhatsApp ordering, delivery zones, email, tracking | |
| 6. Content, SEO & analytics | Real products, policies, sitemap, structured data, GA/Meta Pixel with consent | |
| 7. Testing & deployment | Playwright suite, Vercel staging and production, launch checklist | |

## Known limitations (Milestone 1)

- Links to the shop, product, category, account, cart and info pages show the branded 404 until those milestones are built.
- The newsletter form validates input but **saves nothing** yet, and it says so to the visitor. Saving arrives in Milestone 2.
- The wishlist heart works and is saved in the visitor's browser. Account-linked wishlists come in Milestone 3.
- The WhatsApp number comes from `WHATSAPP_BUSINESS_NUMBER` until admin settings exist.
