import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { siteConfig } from "@/config/site";
import { whatsappUrl } from "@/lib/utils";

/** Floating WhatsApp assistance button shown on every storefront page. */
export function WhatsAppFloat() {
  return (
    <a
      href={whatsappUrl(siteConfig.whatsappNumber, siteConfig.whatsappGreeting)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Vestir Her on WhatsApp"
      className="group fixed bottom-5 right-5 z-30 flex h-14 items-center gap-2 rounded-full bg-[#1f7a4d] pl-4 pr-4 text-white shadow-[var(--shadow-lift)] transition-[padding,background-color] duration-300 hover:bg-[#186640] sm:bottom-7 sm:right-7 sm:pr-5"
    >
      <WhatsAppIcon className="h-6 w-6 shrink-0" />
      <span className="hidden text-[0.7rem] font-medium uppercase tracking-[0.16em] sm:inline">Chat with us</span>
    </a>
  );
}
