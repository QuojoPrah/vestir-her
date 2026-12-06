import type { Metadata } from "next";
import { MeasuringTips, SizeChart } from "@/components/product/size-guide";
import { ListingHeader } from "@/components/shop/listing-header";
import { Container } from "@/components/shared/ui";
import { getSizeChart } from "@/lib/catalog/product";

export const metadata: Metadata = {
  title: "Size guide",
  description: "Find your Vestir Her size: bust, waist and hip measurements in centimetres, with tips for measuring at home.",
  alternates: { canonical: "/size-guide" },
};

export default async function SizeGuidePage() {
  const rows = await getSizeChart();
  return (
    <>
      <ListingHeader crumbs={[{ label: "Home", href: "/" }, { label: "Size guide" }]} eyebrow="Find your fit" title="Size guide" description="Body measurements in centimetres. Some styles fit differently, so check the fit notes on each dress too." />
      <Container className="grid gap-14 py-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:py-16">
        <section aria-labelledby="chart-title">
          <h2 id="chart-title" className="mb-6 text-3xl text-charcoal">Measurements</h2>
          <SizeChart rows={rows} />
        </section>
        <section aria-labelledby="measure-title">
          <h2 id="measure-title" className="mb-6 text-3xl text-charcoal">How to measure</h2>
          <MeasuringTips />
          <p className="mt-6 text-sm text-muted">Still unsure? Message us on WhatsApp with your measurements and we&apos;ll help you choose.</p>
        </section>
      </Container>
    </>
  );
}
