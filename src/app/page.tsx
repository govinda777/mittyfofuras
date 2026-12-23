import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Heart, MessageCircle, Sparkles } from 'lucide-react';
import { CatalogGrid } from '@/components/CatalogGrid';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { buildGeneralQuestionUrl, formatPriceBrl } from '@/domain/whatsapp-order';
import {
  fetchCategories,
  fetchHomePage,
  fetchProducts,
  fetchSiteSettings,
} from '@/lib/sanity';

export default async function HomePage() {
  const [settings, home, categories, products] = await Promise.all([
    fetchSiteSettings(),
    fetchHomePage(),
    fetchCategories(),
    fetchProducts(),
  ]);

  const featuredProduct = products.find((p) => p.featured) ?? products[0];
  const whatsappUrl = buildGeneralQuestionUrl(settings.whatsappNumber);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: settings.storeName,
    url: settings.canonicalUrl,
    description: settings.seoDescription,
    telephone: `+${settings.whatsappNumber}`,
  };

  return (
    <div className="min-h-screen bg-creme text-cacau">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header whatsappNumber={settings.whatsappNumber} />

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-creme-borda bg-white px-3.5 py-1.5 text-xs font-bold text-cacau-suave">
              <Sparkles className="h-4 w-4 text-framboesa" />
              <span>{home.heroBadge}</span>
            </div>

            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-cacau sm:text-5xl">
              {home.heroTitle}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-cacau-suave sm:text-lg">
              {home.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#vitrine"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-framboesa px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-framboesa-hover"
              >
                <span>{home.heroCtaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-menta px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-menta-hover"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>
          </div>

          {featuredProduct && (
            <div className="lg:col-span-5">
              <Link
                href={`/produto/${featuredProduct.slug}`}
                className="block overflow-hidden rounded-3xl border border-creme-borda bg-white p-3 shadow-sm transition hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-creme-suave">
                  <Image
                    src={
                      featuredProduct.previewImages[0]?.url ||
                      '/images/produtos/kit-pascoa-fofo.svg'
                    }
                    alt={featuredProduct.previewImages[0]?.alt || featuredProduct.title}
                    fill
                    priority
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex items-center justify-between px-2 pb-1 pt-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-framboesa">
                      Destaque da Vitrine
                    </p>
                    <p className="font-serif text-lg font-semibold text-cacau">
                      {featuredProduct.title}
                    </p>
                  </div>
                  <span className="rounded-full bg-framboesa-claro px-3.5 py-1.5 font-serif text-base font-bold text-framboesa">
                    {formatPriceBrl(featuredProduct.priceCents)}
                  </span>
                </div>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Como funciona em 3 passos */}
      <section id="como-funciona" className="border-y border-creme-borda bg-white/80 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-menta">
              Simples e humano
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-cacau">
              Como funciona o pedido pelo WhatsApp
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {home.howItWorksSteps.map((step, idx) => (
              <div
                key={step.title}
                className="rounded-3xl border border-creme-borda bg-creme p-6"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-framboesa-claro font-serif text-sm font-bold text-framboesa">
                  {idx + 1}
                </div>
                <h3 className="font-serif text-lg font-semibold text-cacau">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cacau-suave">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vitrine */}
      <CatalogGrid categories={categories} products={products} />

      {/* FAQ */}
      <section id="duvidas" className="border-t border-creme-borda bg-white/80 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-framboesa">
              <Heart className="h-3.5 w-3.5" />
              <span>Dúvidas Frequentes</span>
            </div>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-cacau">
              Tudo explicadinho antes de pedir
            </h2>
          </div>

          <div className="space-y-3">
            {home.faqItems.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-creme-borda bg-white p-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-base font-semibold text-cacau">
                  <span>{faq.question}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-cacau-suave transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-cacau-suave">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer settings={settings} />
    </div>
  );
}
