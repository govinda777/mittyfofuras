import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { ProductPurchaseActions } from '@/components/ProductPurchaseActions';
import { formatPriceBrl } from '@/domain/whatsapp-order';
import { fetchProductBySlug, fetchSiteSettings } from '@/lib/sanity';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    fetchProductBySlug(slug),
    fetchSiteSettings(),
  ]);

  if (!product) {
    return { title: `Produto não encontrado | ${settings.storeName}` };
  }

  return {
    title: `${product.title} | ${settings.storeName}`,
    description: product.shortDescription,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    fetchProductBySlug(slug),
    fetchSiteSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const mainPreview = product.previewImages[0] ?? {
    url: '/images/produtos/kit-pascoa-fofo.svg',
    alt: product.title,
  };

  return (
    <div className="min-h-screen bg-creme text-cacau">
      <Header whatsappNumber={settings.whatsappNumber} />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            href="/#vitrine"
            className="inline-flex items-center gap-1.5 rounded-full border border-creme-borda bg-white px-3.5 py-1.5 text-xs font-bold text-cacau-suave transition hover:text-framboesa"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar para a vitrine</span>
          </Link>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-creme-borda bg-white p-3 shadow-sm">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-creme-suave">
                <Image
                  src={mainPreview.url}
                  alt={mainPreview.alt}
                  fill
                  priority
                  unoptimized={mainPreview.url.endsWith('.svg')}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <p className="px-2 pt-3 text-center text-xs font-semibold text-cacau-suave">
                Imagens ilustrativas de preview · Arquivo digital em alta resolução
              </p>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              {product.formats.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-full bg-mel-claro px-3 py-1 text-xs font-bold text-cacau-suave"
                >
                  {fmt}
                </span>
              ))}
            </div>

            <div>
              <h1 className="font-serif text-3xl font-semibold text-cacau sm:text-4xl">
                {product.title}
              </h1>
              <p className="mt-3 font-serif text-3xl font-bold text-framboesa">
                {formatPriceBrl(product.priceCents)}
              </p>
            </div>

            <p className="text-base leading-relaxed text-cacau-suave">{product.description}</p>

            <ul className="space-y-2 rounded-2xl border border-creme-borda bg-white p-4 text-sm text-cacau-suave">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-menta" />
                <span>
                  Produto 100% digital ({product.formats.join(', ')}) — verifique a compatibilidade
                  com seu software de corte/impressão
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-menta" />
                <span>Atendimento direto no WhatsApp com a Andreia (Mit)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-menta" />
                <span>
                  Direito de arrependimento em 7 dias e garantia legal (
                  <Link
                    href="/politica-de-reembolso"
                    className="font-semibold text-cacau underline decoration-creme-borda underline-offset-2 hover:text-framboesa"
                  >
                    ver Política de Reembolso
                  </Link>
                  )
                </span>
              </li>
            </ul>

            <ProductPurchaseActions
              product={product}
              whatsappNumber={settings.whatsappNumber}
              baseUrl={settings.canonicalUrl}
            />
          </div>
        </div>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
