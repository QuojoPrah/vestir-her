/**
 * Database seed. Safe to run repeatedly (everything is an upsert).
 *
 *   npm run db:seed                         reference data + demo catalogue
 *   SEED_DEMO_PRODUCTS=false npm run db:seed  reference data only (production)
 *
 * Reference data: sizes with the size guide, colours, categories, delivery
 * methods/zones, store settings and the homepage hero banner.
 *
 * Delivery fees below are PLACEHOLDERS so checkout can be tested — the owner
 * must review them in Admin → Delivery before launch. Demo products are
 * flagged isDemo = true and can be removed in one step.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type GhanaRegion } from "../src/generated/prisma/client";
import { demoProducts } from "../src/lib/demo-content";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL! }) });

// Women's dress sizes (cm). Typical ranges — the owner can edit them in admin.
const SIZES = [
  { name: "XS", bust: [78, 82], waist: [60, 64], hips: [86, 90] },
  { name: "S", bust: [83, 87], waist: [65, 69], hips: [91, 95] },
  { name: "M", bust: [88, 92], waist: [70, 74], hips: [96, 100] },
  { name: "L", bust: [93, 98], waist: [75, 80], hips: [101, 106] },
  { name: "XL", bust: [99, 105], waist: [81, 87], hips: [107, 113] },
  { name: "XXL", bust: [106, 112], waist: [88, 94], hips: [114, 120] },
];

const CATEGORIES: { name: string; description: string; home?: boolean }[] = [
  { name: "Dinner Dresses", description: "Sculpted silhouettes for nights to remember.", home: true },
  { name: "Church Dresses", description: "Graceful, modest and beautifully finished.", home: true },
  { name: "Office Wear", description: "Polished pieces for the working week.", home: true },
  { name: "Casual Dresses", description: "Easy, effortless and made for the weekend.", home: true },
  { name: "Evening Dresses", description: "Satin, mesh and drama for after dark." },
  { name: "Maxi Dresses", description: "Floor-skimming lengths that move with you." },
  { name: "Midi Dresses", description: "The elegant in-between length.", home: true },
  { name: "Mini Dresses", description: "Short, sharp and made to be seen." },
  { name: "Bodycon Dresses", description: "Figure-hugging fits that celebrate every curve." },
  { name: "Party Dresses", description: "Statement looks for your celebration.", home: true },
  { name: "Birthday Outfits", description: "Your day, your look." },
  { name: "Two-Piece Sets", description: "Coordinated sets you can wear together or apart." },
];

// Extra categories each demo product appears in (beyond its primary one).
const EXTRA_CATEGORIES: Record<string, string[]> = {
  "blush-ruched-midi": ["Midi Dresses", "Dinner Dresses", "Birthday Outfits"],
  "noir-evening-column": ["Maxi Dresses", "Dinner Dresses"],
  "scarlet-occasion-wrap": ["Midi Dresses", "Evening Dresses"],
  "citrine-fitted-midi": ["Bodycon Dresses", "Midi Dresses"],
  "garden-bloom-a-line": ["Midi Dresses", "Casual Dresses"],
  "cobalt-satin-maxi": ["Maxi Dresses", "Dinner Dresses"],
  "terracotta-day-dress": ["Midi Dresses"],
  "ivory-office-sheath": ["Bodycon Dresses", "Church Dresses"],
  "wine-velvet-mini": ["Mini Dresses", "Party Dresses"],
  "emerald-two-piece": ["Office Wear", "Casual Dresses"],
  "nude-mesh-maxi": ["Evening Dresses", "Party Dresses"],
  "midnight-sunday-midi": ["Midi Dresses", "Office Wear"],
};

const DESCRIPTIONS: Record<string, string> = {
  "blush-ruched-midi":
    "A blush-pink stretch jersey midi with a sheer mesh yoke, round neckline and long fitted sleeves. Horizontal ruching from waist to hem sculpts the silhouette and moves with you.",
  "noir-evening-column": "A floor-length black column with clean lines and a softly structured bodice — effortless for black-tie dinners.",
  "scarlet-occasion-wrap": "A scarlet wrap dress with a flattering V-neck and tie waist that adjusts to your shape.",
  "citrine-fitted-midi": "A lime fitted midi in body-skimming stretch fabric with long sleeves — bold colour, simple shape.",
  "garden-bloom-a-line": "A floral A-line midi with a fitted bodice and full skirt, perfect for Sunday service and garden celebrations.",
  "cobalt-satin-maxi": "A cobalt satin maxi with a fluid drape and fluttered sleeves that catches the light beautifully.",
  "terracotta-day-dress": "A breezy terracotta day dress with an easy A-line skirt for weekends and brunch.",
  "ivory-office-sheath": "A tailored ivory sheath with long sleeves and a clean neckline — polished from meeting to dinner.",
  "wine-velvet-mini": "A wine velvet mini with a fitted bodice and flared hem, made for birthday nights.",
  "emerald-two-piece": "An emerald two-piece: a cropped top and high-waisted midi skirt you can wear together or apart.",
  "nude-mesh-maxi": "A nude maxi with a sheer mesh overlay and fitted lining for a sleek, sculpted evening look.",
  "midnight-sunday-midi": "A midnight-blue A-line midi with short sleeves and a modest neckline — timeless for church and occasions.",
};

/** Deterministic pseudo-random stock so re-seeding gives the same numbers. */
function stockFor(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 7; // 0–6 units, some variants sold out
}

const ACCRA_AREAS = [
  "Accra", "Osu", "Labone", "Cantonments", "Airport Residential", "East Legon", "Legon", "Madina", "Adenta",
  "Spintex", "Teshie", "Nungua", "Dzorwulu", "Abelemkpe", "Tesano", "Achimota", "Lapaz", "Dansoman",
  "Kaneshie", "Adabraka", "Ridge", "Asylum Down", "Haatso", "Dome", "Kokomlemle", "North Kaneshie", "Mamprobi",
];

const ALL_REGIONS: GhanaRegion[] = [
  "AHAFO", "ASHANTI", "BONO", "BONO_EAST", "CENTRAL", "EASTERN", "GREATER_ACCRA", "NORTH_EAST", "NORTHERN",
  "OTI", "SAVANNAH", "UPPER_EAST", "UPPER_WEST", "VOLTA", "WESTERN", "WESTERN_NORTH",
];

async function seedReferenceData() {
  for (const [i, s] of SIZES.entries()) {
    const data = {
      sortOrder: i,
      bustMinCm: s.bust[0], bustMaxCm: s.bust[1],
      waistMinCm: s.waist[0], waistMaxCm: s.waist[1],
      hipsMinCm: s.hips[0], hipsMaxCm: s.hips[1],
    };
    await db.size.upsert({ where: { name: s.name }, update: {}, create: { name: s.name, ...data } });
  }

  const colours = new Map<string, string>();
  for (const p of demoProducts) for (const c of p.colours) colours.set(c.name, c.hex.toUpperCase());
  for (const [name, hex] of colours) await db.colour.upsert({ where: { name }, update: {}, create: { name, hex } });

  for (const [i, c] of CATEGORIES.entries()) {
    const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    await db.category.upsert({
      where: { slug },
      update: {},
      create: { name: c.name, slug, description: c.description, sortOrder: i, showOnHomepage: !!c.home },
    });
  }

  // Delivery: methods, zones and PLACEHOLDER rates (review before launch).
  const standard = await db.deliveryMethod.upsert({
    where: { name: "Standard delivery" }, update: {},
    create: { name: "Standard delivery", description: "Delivered to your door by our rider or courier.", sortOrder: 0 },
  });
  const express = await db.deliveryMethod.upsert({
    where: { name: "Express (same day)" }, update: {},
    create: { name: "Express (same day)", description: "Order before 12 noon for same-day delivery.", sortOrder: 1 },
  });
  const pickup = await db.deliveryMethod.upsert({
    where: { name: "Pickup in Accra" }, update: {},
    create: { name: "Pickup in Accra", description: "Collect from our Accra pickup point — we'll WhatsApp you the details.", sortOrder: 2 },
  });

  const zones = [
    { name: "Accra (central)", regions: ["GREATER_ACCRA"] as GhanaRegion[], areas: ACCRA_AREAS, priority: 20,
      rates: [[standard.id, 3500, 1, 2], [express.id, 6000, 0, 0], [pickup.id, 0, 0, 1]] as const },
    { name: "Greater Accra (outer)", regions: ["GREATER_ACCRA"] as GhanaRegion[], areas: [], priority: 10,
      rates: [[standard.id, 5000, 1, 3]] as const },
    { name: "Ashanti & Central", regions: ["ASHANTI", "CENTRAL"] as GhanaRegion[], areas: [], priority: 5,
      rates: [[standard.id, 7000, 2, 4]] as const },
    { name: "Rest of Ghana", regions: ALL_REGIONS.filter((r) => !["GREATER_ACCRA", "ASHANTI", "CENTRAL"].includes(r)), areas: [], priority: 0,
      rates: [[standard.id, 9000, 3, 6]] as const },
  ];
  for (const [i, z] of zones.entries()) {
    const existing = await db.deliveryZone.findFirst({ where: { name: z.name } });
    const zone = existing ?? (await db.deliveryZone.create({
      data: { name: z.name, regions: z.regions, areas: z.areas, priority: z.priority, sortOrder: i },
    }));
    for (const [methodId, fee, etaMin, etaMax] of z.rates) {
      await db.deliveryRate.upsert({
        where: { zoneId_methodId: { zoneId: zone.id, methodId } },
        update: {},
        create: { zoneId: zone.id, methodId, fee, etaMinDays: etaMin, etaMaxDays: etaMax, freeOverSubtotal: methodId === standard.id ? 150000 : null },
      });
    }
  }

  await db.storeSettings.upsert({
    where: { id: "store" },
    update: {},
    create: {
      id: "store",
      city: "Accra",
      announcements: ["Welcome to Vestir Her", "Nationwide delivery across Ghana", "Discover your next favourite outfit", "New styles are here"],
      whatsappNumber: process.env.WHATSAPP_BUSINESS_NUMBER || null,
    },
  });

  if ((await db.banner.count({ where: { placement: "HERO" } })) === 0) {
    await db.banner.create({
      data: {
        placement: "HERO",
        eyebrow: "New season · Accra",
        title: "Find Your Style. | Wear Your Confidence.",
        subtitle: "Discover beautiful dresses designed to make every moment feel special.",
        imageUrl: "/images/demo/blush-ruched-midi.jpg",
        imageAlt: "Blush-pink ruched midi dress with sheer mesh yoke and long sleeves, styled in a boutique",
        ctaLabel: "Shop Collection", ctaHref: "/shop",
        secondaryLabel: "Explore New Arrivals", secondaryHref: "/shop?sort=newest",
      },
    });
  }
}

async function seedDemoCatalogue() {
  const sizes = new Map((await db.size.findMany()).map((s) => [s.name, s.id]));
  const colours = new Map((await db.colour.findMany()).map((c) => [c.name, c.id]));
  const categories = new Map((await db.category.findMany()).map((c) => [c.name, c.id]));

  for (const [index, p] of demoProducts.entries()) {
    const base = `VH-${p.slug.split("-").map((w) => w.slice(0, 3)).join("").toUpperCase().slice(0, 9)}`;
    const primaryCategoryId = categories.get(p.category) ?? null;
    const product = await db.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        name: p.name,
        sku: base,
        shortDescription: DESCRIPTIONS[p.slug]?.split(" — ")[0].split(".")[0],
        description: DESCRIPTIONS[p.slug] ?? p.name,
        price: p.price,
        salePrice: p.salePrice ?? null,
        status: "ACTIVE",
        isNewArrival: !!p.isNew,
        isBestSeller: !!p.isBestSeller,
        isFeatured: index < 4,
        isDemo: true,
        publishedAt: new Date(Date.UTC(2026, 10, 1 + index)),
        primaryCategoryId,
        sizingNote: p.silhouette === "bodycon" ? "Stretch fabric with a close fit. Between sizes? Choose your usual size for a snug fit, or size up for comfort." : null,
        fabricAndCare: "Hand wash cold or gentle machine wash inside out. Do not tumble dry. Cool iron if needed.",
        seoDescription: `${p.name} — ${p.category.toLowerCase()} from Vestir Her, Accra. Nationwide delivery across Ghana.`,
        images: p.image ? { create: [{ url: p.image.src, alt: p.image.alt, width: 960, height: 1280, sortOrder: 0 }] } : undefined,
      },
    });

    const categoryNames = [p.category, ...(EXTRA_CATEGORIES[p.slug] ?? [])];
    for (const [i, name] of categoryNames.entries()) {
      const categoryId = categories.get(name);
      if (!categoryId) continue;
      await db.productCategory.upsert({
        where: { productId_categoryId: { productId: product.id, categoryId } },
        update: {},
        create: { productId: product.id, categoryId, sortOrder: index * 10 + i },
      });
    }

    for (const colour of p.colours) {
      for (const size of p.sizes) {
        const sizeId = sizes.get(size)!;
        const colourId = colours.get(colour.name)!;
        const sku = `${base}-${size}-${colour.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}`;
        const existing = await db.productVariant.findUnique({ where: { productId_sizeId_colourId: { productId: product.id, sizeId, colourId } } });
        if (existing) continue;
        const stock = stockFor(sku);
        await db.productVariant.create({
          data: {
            productId: product.id, sizeId, colourId, sku, stockOnHand: stock,
            inventory: stock > 0 ? { create: { type: "RESTOCK", onHandDelta: stock, note: "Demo seed stock" } } : undefined,
          },
        });
      }
    }
  }

  const evening = await db.collection.upsert({
    where: { slug: "evening-edit" },
    update: {},
    create: {
      slug: "evening-edit",
      name: "The Evening Edit",
      headline: "Made for Your Moments.",
      description: "Satin, mesh and sculpted silhouettes in deep jewel tones — chosen for dinners, celebrations and every evening you want to remember.",
      isFeatured: true,
    },
  });
  const eveningSlugs = ["noir-evening-column", "cobalt-satin-maxi", "scarlet-occasion-wrap", "nude-mesh-maxi", "blush-ruched-midi"];
  for (const [i, slug] of eveningSlugs.entries()) {
    const product = await db.product.findUnique({ where: { slug } });
    if (!product) continue;
    await db.collectionProduct.upsert({
      where: { collectionId_productId: { collectionId: evening.id, productId: product.id } },
      update: {},
      create: { collectionId: evening.id, productId: product.id, sortOrder: i },
    });
  }
}

async function main() {
  await seedReferenceData();
  if (process.env.SEED_DEMO_PRODUCTS !== "false") await seedDemoCatalogue();
  const [products, variants, units] = await Promise.all([
    db.product.count(),
    db.productVariant.count(),
    db.productVariant.aggregate({ _sum: { stockOnHand: true } }),
  ]);
  console.log(`Seeded: ${products} products, ${variants} variants, ${units._sum.stockOnHand ?? 0} units in stock.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
