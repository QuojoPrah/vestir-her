"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { ButtonLink } from "@/components/shared/ui";

export type HeroSlide = {
  eyebrow: string;
  title: [string, string];
  subtitle: string;
  image: { src: string; alt: string };
  caption?: { label: string; href: string };
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ slide }: { slide: HeroSlide }) {
  const reduce = useReducedMotion();
  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1, delay, ease } };

  return (
    <section className="relative overflow-hidden bg-ivory" aria-label="Featured">
      <div className="relative mx-auto grid min-h-[calc(100svh-7rem)] max-w-[88rem] lg:min-h-[calc(100dvh-8.25rem)] lg:grid-cols-12">
        {/* Image */}
        <motion.div
          className="absolute inset-0 overflow-hidden lg:relative lg:inset-auto lg:order-2 lg:col-span-7"
          {...(reduce ? {} : { initial: { scale: 1.06 }, animate: { scale: 1 }, transition: { duration: 1.6, ease } })}
        >
          <Image src={slide.image.src} alt={slide.image.alt} fill priority sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-wine/90 via-wine/25 to-transparent lg:bg-gradient-to-r lg:from-ivory/25 lg:via-transparent" />
          {slide.caption && (
            <a
              href={slide.caption.href}
              className="absolute bottom-6 left-6 hidden border border-ivory/60 bg-ivory/90 px-5 py-4 backdrop-blur transition-colors hover:bg-ivory lg:block"
            >
              <span className="eyebrow block text-gold">Featured</span>
              <span className="mt-1 block font-display text-xl text-charcoal">{slide.caption.label}</span>
            </a>
          )}
        </motion.div>

        {/* Copy */}
        <div className="relative z-10 flex flex-col justify-end px-5 pb-12 pt-48 sm:px-10 sm:pb-16 lg:order-1 lg:col-span-5 lg:justify-center lg:pt-0 lg:px-10 lg:pb-0 xl:pl-10 xl:pr-16">
          <motion.p {...rise(0.2)} className="eyebrow mb-6 text-gold-soft lg:text-burgundy">
            {slide.eyebrow}
          </motion.p>
          <motion.h1 {...rise(0.35)} className="text-[3.1rem] leading-[0.98] text-ivory sm:text-7xl lg:text-[5.4rem] lg:text-charcoal xl:text-[6.2rem]">
            {slide.title[0]}
            <br />
            <em className="font-normal text-gold-soft lg:text-burgundy">{slide.title[1]}</em>
          </motion.h1>
          <motion.p {...rise(0.5)} className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-ivory/85 lg:text-muted">
            {slide.subtitle}
          </motion.p>
          <motion.div {...rise(0.65)} className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={slide.primary.href} className="max-lg:bg-ivory max-lg:text-wine max-lg:hover:bg-gold-soft">
              {slide.primary.label}
            </ButtonLink>
            <ButtonLink href={slide.secondary.href} variant="secondary" className="max-lg:border-ivory/70 max-lg:text-ivory max-lg:hover:bg-ivory max-lg:hover:text-wine">
              {slide.secondary.label}
            </ButtonLink>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
