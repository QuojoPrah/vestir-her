import { Suspense } from "react";
import { CartCount } from "@/components/cart/cart-count";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { SiteHeader } from "@/components/navigation/site-header";
import { getPublicSettings } from "@/lib/catalog/queries";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const settings = await getPublicSettings();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-burgundy focus:px-4 focus:py-2 focus:text-ivory">
        Skip to content
      </a>
      <AnnouncementBar messages={settings.announcements} />
      <SiteHeader
        cartCount={
          <Suspense fallback={null}>
            <CartCount />
          </Suspense>
        }
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFloat number={settings.whatsappNumber} greeting={settings.whatsappGreeting} />
    </>
  );
}
