import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Container } from "@/components/shared/ui";
import { unsubscribe } from "@/lib/newsletter";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

async function Result({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const ok = await unsubscribe(token);
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">{ok ? "You've been unsubscribed." : "This link isn't valid"}</h1>
      <p className="mt-5 text-muted">{ok ? "You won't receive any more newsletter emails from us. Order updates are not affected." : "The link may have expired or already been used."}</p>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/newsletter/unsubscribe">) {
  return (
    <Container className="flex min-h-[55vh] max-w-xl flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow mb-5 text-gold">Newsletter</p>
      <Suspense fallback={<p className="text-muted">One moment…</p>}>
        <Result searchParams={searchParams as Promise<{ token?: string }>} />
      </Suspense>
      <ButtonLink href="/" className="mt-10">
        Continue shopping
      </ButtonLink>
    </Container>
  );
}
