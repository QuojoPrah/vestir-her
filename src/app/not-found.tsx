import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { ButtonLink, Container } from "@/components/shared/ui";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow text-gold">Page not found</p>
      <h1 className="mt-5 text-5xl sm:text-6xl">This page has stepped out.</h1>
      <p className="mt-5 max-w-md text-muted">The page you&apos;re looking for doesn&apos;t exist yet or has moved.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/shop">Shop dresses</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Back home
        </ButtonLink>
      </div>
    </Container>
      </main>
      <SiteFooter />
    </>
  );
}
