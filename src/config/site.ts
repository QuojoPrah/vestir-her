/**
 * Brand constants and navigation.
 *
 * Values the owner should be able to change without code (WhatsApp number,
 * announcements, contact details, social links) move into the StoreSettings
 * table in Milestone 2. Until then they live here, and the WhatsApp number is
 * read from the environment.
 */
export const siteConfig = {
  name: "Vestir Her",
  wordmark: "VESTIR HER",
  tagline: "Wear the Mood.",
  slogan: "Dress • Express • Be You.",
  description:
    "Elegant women's dresses for dinners, church, the office, birthdays and every moment in between. Shop online from Accra with nationwide delivery across Ghana.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  location: "Accra, Ghana",
  currency: "GHS",
  instagram: { handle: "@vestir_her", url: "https://www.instagram.com/vestir_her/" },
  whatsappNumber: process.env.WHATSAPP_BUSINESS_NUMBER ?? "",
  whatsappGreeting: "Hello Vestir Her, I would like assistance with your dresses.",
  announcements: [
    "Welcome to Vestir Her",
    "Nationwide delivery across Ghana",
    "Discover your next favourite outfit",
    "New styles are here",
  ],
} as const;

export type NavLink = { label: string; href: string; children?: NavLink[] };

export const mainNav: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "New Arrivals", href: "/shop?sort=newest" },
  {
    label: "Dresses",
    href: "/shop",
    children: [
      { label: "Dinner Dresses", href: "/categories/dinner-dresses" },
      { label: "Church Dresses", href: "/categories/church-dresses" },
      { label: "Office Wear", href: "/categories/office-wear" },
      { label: "Evening Dresses", href: "/categories/evening-dresses" },
      { label: "Bodycon Dresses", href: "/categories/bodycon-dresses" },
      { label: "Maxi Dresses", href: "/categories/maxi-dresses" },
      { label: "Midi Dresses", href: "/categories/midi-dresses" },
      { label: "Party Dresses", href: "/categories/party-dresses" },
      { label: "Two-Piece Sets", href: "/categories/two-piece-sets" },
    ],
  },
  { label: "Collections", href: "/collections" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerNav = {
  shop: [
    { label: "All Dresses", href: "/shop" },
    { label: "New Arrivals", href: "/shop?sort=newest" },
    { label: "Best Sellers", href: "/shop?sort=best-selling" },
    { label: "Collections", href: "/collections" },
  ],
  care: [
    { label: "Contact Us", href: "/contact" },
    { label: "FAQs", href: "/faq" },
    { label: "Size Guide", href: "/size-guide" },
    { label: "Shipping", href: "/shipping" },
    { label: "Returns", href: "/returns" },
    { label: "Order Tracking", href: "/orders/track" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/legal/privacy" },
    { label: "Terms & Conditions", href: "/legal/terms" },
    { label: "Refund Policy", href: "/legal/refunds" },
    { label: "Cookie Policy", href: "/legal/cookies" },
  ],
} satisfies Record<string, NavLink[]>;

export const paymentMethods = ["MTN MoMo", "Telecel Cash", "AT Money", "Visa", "Mastercard"] as const;
