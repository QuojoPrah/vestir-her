/**
 * DEMONSTRATION CONTENT — replace before launch.
 *
 * Milestone 1 has no database yet, so the homepage reads from this file.
 * In Milestone 2 these records move into PostgreSQL (seeded from here) and the
 * homepage reads from the database instead. Prices are in pesewas.
 *
 * Only `blush-ruched-midi` has a real photograph (supplied by the owner).
 * Every other product renders a labelled illustration until real photos are
 * uploaded through the admin dashboard.
 */

export type Silhouette = "bodycon" | "a-line" | "maxi" | "mini" | "two-piece" | "wrap";

export type Colour = { name: string; hex: string };

export type DemoProduct = {
  slug: string;
  name: string;
  category: string;
  price: number;
  salePrice?: number;
  colours: Colour[];
  sizes: string[];
  image?: { src: string; alt: string };
  silhouette: Silhouette;
  isNew?: boolean;
  isBestSeller?: boolean;
};

const C = {
  blush: { name: "Blush Pink", hex: "#efb3a6" },
  black: { name: "Black", hex: "#1d1b1c" },
  red: { name: "Scarlet", hex: "#b3122e" },
  lime: { name: "Lime", hex: "#b9cf3a" },
  floral: { name: "Floral Print", hex: "#d98a9a" },
  cobalt: { name: "Cobalt Blue", hex: "#25439a" },
  navy: { name: "Midnight", hex: "#1f2a4d" },
  rust: { name: "Rust", hex: "#a64b23" },
  ivory: { name: "Ivory", hex: "#f4ecdf" },
  nude: { name: "Nude", hex: "#d7b49a" },
  wine: { name: "Wine", hex: "#5a1426" },
  emerald: { name: "Emerald", hex: "#1e5d47" },
} satisfies Record<string, Colour>;

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

export const demoProducts: DemoProduct[] = [
  {
    slug: "blush-ruched-midi",
    name: "Amara Blush Ruched Midi",
    category: "Bodycon Dresses",
    price: 45000,
    colours: [C.blush, C.black],
    sizes: ["S", "M", "L", "XL"],
    image: {
      src: "/images/demo/blush-ruched-midi.jpg",
      alt: "Blush-pink long-sleeve ruched midi dress with sheer mesh chest panel, shown on a dress form",
    },
    silhouette: "bodycon",
    isNew: true,
    isBestSeller: true,
  },
  { slug: "noir-evening-column", name: "Noir Evening Column", category: "Evening Dresses", price: 52000, colours: [C.black], sizes: SIZES, silhouette: "maxi", isNew: true },
  { slug: "scarlet-occasion-wrap", name: "Scarlet Occasion Wrap", category: "Dinner Dresses", price: 48000, salePrice: 41000, colours: [C.red, C.wine], sizes: SIZES, silhouette: "wrap", isBestSeller: true },
  { slug: "citrine-fitted-midi", name: "Citrine Fitted Midi", category: "Party Dresses", price: 39000, colours: [C.lime], sizes: ["S", "M", "L"], silhouette: "bodycon", isNew: true },
  { slug: "garden-bloom-a-line", name: "Garden Bloom A-Line", category: "Church Dresses", price: 42000, colours: [C.floral, C.ivory], sizes: SIZES, silhouette: "a-line", isBestSeller: true },
  { slug: "cobalt-satin-maxi", name: "Cobalt Satin Maxi", category: "Evening Dresses", price: 58000, colours: [C.cobalt, C.navy], sizes: SIZES, silhouette: "maxi", isNew: true },
  { slug: "terracotta-day-dress", name: "Terracotta Day Dress", category: "Casual Dresses", price: 32000, colours: [C.rust, C.nude], sizes: SIZES, silhouette: "a-line" },
  { slug: "ivory-office-sheath", name: "Ivory Office Sheath", category: "Office Wear", price: 41000, colours: [C.ivory, C.black], sizes: SIZES, silhouette: "bodycon", isBestSeller: true },
  { slug: "wine-velvet-mini", name: "Wine Velvet Mini", category: "Birthday Outfits", price: 36000, colours: [C.wine], sizes: ["XS", "S", "M", "L"], silhouette: "mini", isNew: true },
  { slug: "emerald-two-piece", name: "Emerald Two-Piece Set", category: "Two-Piece Sets", price: 44000, colours: [C.emerald, C.black], sizes: SIZES, silhouette: "two-piece", isBestSeller: true },
  { slug: "nude-mesh-maxi", name: "Nude Mesh Maxi", category: "Maxi Dresses", price: 47000, colours: [C.nude, C.black], sizes: SIZES, silhouette: "maxi" },
  { slug: "midnight-sunday-midi", name: "Midnight Sunday Midi", category: "Church Dresses", price: 40000, colours: [C.navy, C.wine], sizes: SIZES, silhouette: "a-line", isBestSeller: true },
];

export type CategoryTile = {
  title: string;
  description: string;
  href: string;
  tone: string;
  silhouette: Silhouette;
  image?: { src: string; alt: string };
};

export const homeCategories: CategoryTile[] = [
  { title: "Dinner & Evening", description: "Sculpted silhouettes for nights to remember.", href: "/categories/evening-dresses", tone: "#4b1022", silhouette: "maxi" },
  { title: "Church & Occasion", description: "Graceful, modest and beautifully finished.", href: "/categories/church-dresses", tone: "#c6a15b", silhouette: "a-line" },
  { title: "Office & Workwear", description: "Polished pieces for the working week.", href: "/categories/office-wear", tone: "#6b6168", silhouette: "bodycon" },
  { title: "Casual Wear", description: "Easy, effortless and made for the weekend.", href: "/categories/casual-dresses", tone: "#a64b23", silhouette: "wrap" },
  { title: "Party & Birthday", description: "Statement looks for your celebration.", href: "/categories/party-dresses", tone: "#b3122e", silhouette: "mini" },
  {
    title: "Maxi & Midi",
    description: "Lengths that move with you.",
    href: "/categories/midi-dresses",
    tone: "#efb3a6",
    silhouette: "bodycon",
    image: { src: "/images/demo/blush-ruched-midi.jpg", alt: "Blush ruched midi dress" },
  },
];

export const occasions = [
  { title: "Church Looks", href: "/categories/church-dresses", tone: "#ede2d3", silhouette: "a-line" as Silhouette },
  { title: "Dinner Date", href: "/categories/dinner-dresses", tone: "#5a1426", silhouette: "wrap" as Silhouette },
  { title: "Office Elegance", href: "/categories/office-wear", tone: "#d7c6b2", silhouette: "bodycon" as Silhouette },
  { title: "Birthday Glam", href: "/categories/birthday-outfits", tone: "#b3122e", silhouette: "mini" as Silhouette },
  { title: "Weekend Style", href: "/categories/casual-dresses", tone: "#a64b23", silhouette: "two-piece" as Silhouette },
];

export const brandPillars = [
  { title: "Carefully selected styles", body: "Every piece is chosen for fit, finish and how it makes you feel." },
  { title: "Beautiful designs", body: "Considered details — ruching, mesh, drape — that photograph and wear well." },
  { title: "Comfort & confidence", body: "Stretch fabrics and flattering cuts you can wear from day into night." },
  { title: "For every occasion", body: "From Sunday service to a birthday dinner, there is a dress for the moment." },
];
