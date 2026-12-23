'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react';
import type { CategoryData, ProductData } from '@/types/catalog';
import { formatPriceBrl } from '@/domain/whatsapp-order';
import { useCart } from './CartContext';

export function CatalogGrid({
  categories,
  products,
}: {
  categories: CategoryData[];
  products: ProductData[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [justAddedSlug, setJustAddedSlug] = useState<string | null>(null);
  const { addItem, openCart } = useCart();

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'all') return products;
    return products.filter((p) => p.categorySlug === selectedCategory);
  }, [products, selectedCategory]);

  const handleAdd = (product: ProductData) => {
    addItem(product, 1);
    setJustAddedSlug(product.slug);
    window.setTimeout(() => {
      setJustAddedSlug((curr) => (curr === product.slug ? null : curr));
    }, 1500);
  };

  return (
    <section id="vitrine" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-framboesa">
            Catálogo Digital
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-cacau">
            Escolha suas fofuras prontas para imprimir
          </h2>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por categoria">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedCategory === 'all'
                ? 'bg-cacau text-white'
                : 'border border-creme-borda bg-white text-cacau-suave hover:border-framboesa/40'
            }`}
          >
            Todos ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold transition ${
                selectedCategory === cat.slug
                  ? 'bg-cacau text-white'
                  : 'border border-creme-borda bg-white text-cacau-suave hover:border-framboesa/40'
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProducts.map((product) => {
          const preview = product.previewImages[0] ?? {
            url: '/images/produtos/kit-pascoa-fofo.svg',
            alt: product.title,
          };
          const isAdded = justAddedSlug === product.slug;

          return (
            <article
              key={product.id}
              data-testid={`product-card-${product.slug}`}
              className="flex flex-col overflow-hidden rounded-3xl border border-creme-borda bg-white shadow-sm transition hover:shadow-md"
            >
              <Link
                href={`/produto/${product.slug}`}
                className="relative aspect-[4/3] w-full overflow-hidden bg-creme-suave"
              >
                <Image
                  src={preview.url}
                  alt={preview.alt}
                  fill
                  unoptimized={preview.url.endsWith('.svg')}
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition duration-300 hover:scale-[1.03]"
                />
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {product.formats.map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-full bg-mel-claro px-2.5 py-0.5 text-[11px] font-bold text-cacau-suave"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>

                <Link href={`/produto/${product.slug}`}>
                  <h3 className="font-serif text-xl font-semibold text-cacau transition hover:text-framboesa">
                    {product.title}
                  </h3>
                </Link>

                <p className="mt-2 flex-1 text-sm leading-relaxed text-cacau-suave">
                  {product.shortDescription}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-creme-borda pt-4">
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-cacau-suave">
                      Arquivo digital
                    </span>
                    <span className="font-serif text-2xl font-bold text-cacau">
                      {formatPriceBrl(product.priceCents)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdd(product)}
                      data-testid={`add-to-cart-${product.slug}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-framboesa px-4 py-2 text-xs font-bold text-white transition hover:bg-framboesa-hover"
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Adicionado</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-4 w-4" />
                          <span>Adicionar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-bold">
                  <Link
                    href={`/produto/${product.slug}`}
                    className="inline-flex items-center gap-1 text-cacau-suave transition hover:text-framboesa"
                  >
                    <span>Ver detalhes</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {isAdded && (
                    <button
                      type="button"
                      onClick={openCart}
                      className="text-menta underline hover:text-menta-hover"
                    >
                      Ver carrinho
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
