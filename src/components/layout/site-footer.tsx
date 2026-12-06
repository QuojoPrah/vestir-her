import Link from "next/link";
import { InstagramIcon, WhatsAppIcon } from "@/components/shared/brand-icons";
import { Container } from "@/components/shared/ui";
import { footerNav, paymentMethods, siteConfig, type NavLink } from "@/config/site";
import type { StorePublicSettings } from "@/lib/catalog/types";
import { whatsappUrl } from "@/lib/utils";
import { Logo } from "./logo";

function Column({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <div>
      <h3 className="eyebrow mb-5 font-sans text-gold-soft">{title}</h3>
      <ul className="space-y-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="link-underline text-sm text-ivory/75 hover:text-ivory">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter({ settings }: { settings?: StorePublicSettings }) {
  const wa = settings?.whatsappNumber ?? siteConfig.whatsappNumber;
  const greeting = settings?.whatsappGreeting ?? siteConfig.whatsappGreeting;
  const instagram = settings?.instagramUrl ?? siteConfig.instagram.url;
  return (
    <footer className="mt-auto bg-wine text-ivory">
      <Container className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-20">
        <div className="max-w-sm">
          <Logo tone="light" className="items-start" />
          <p className="mt-6 text-sm leading-relaxed text-ivory/70">
            Elegant, carefully selected dresses for every moment. Based in {siteConfig.location}, delivering nationwide across Ghana.
          </p>
          <p className="mt-4 font-display text-lg italic text-gold-soft">{siteConfig.slogan}</p>
          <div className="mt-6 flex gap-3">
            <a
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Vestir Her on Instagram (${siteConfig.instagram.handle})`}
              className="inline-flex h-10 w-10 items-center justify-center border border-ivory/25 transition-colors hover:border-gold hover:text-gold"
            >
              <InstagramIcon className="h-[18px] w-[18px]" />
            </a>
            <a
              href={whatsappUrl(wa, greeting)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Vestir Her on WhatsApp"
              className="inline-flex h-10 w-10 items-center justify-center border border-ivory/25 transition-colors hover:border-gold hover:text-gold"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
            </a>
          </div>
        </div>
        <Column title="Shop" links={footerNav.shop} />
        <Column title="Customer Care" links={footerNav.care} />
        <Column title="Legal" links={footerNav.legal} />
      </Container>
      <div className="border-t border-ivory/10">
        <Container className="flex flex-col gap-4 py-6 text-xs text-ivory/55 md:flex-row md:items-center md:justify-between">
          <p>© {siteConfig.name}. All rights reserved. · {siteConfig.location}</p>
          <ul className="flex flex-wrap gap-2" aria-label="Accepted payment methods">
            {paymentMethods.map((m) => (
              <li key={m} className="border border-ivory/15 px-2.5 py-1 text-[0.65rem] tracking-wide text-ivory/70">
                {m}
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </footer>
  );
}
