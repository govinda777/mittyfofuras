'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  ShoppingBag,
} from 'lucide-react';
import type { ProductData } from '@/types/catalog';
import { buildProductQuestionUrl } from '@/domain/whatsapp-order';
import { useCart } from './CartContext';

interface OrderResult {
  orderCode: string;
  whatsappUrl: string;
  message: string;
  amountCents: number;
}

export function ProductPurchaseActions({
  product,
  whatsappNumber,
  baseUrl,
}: {
  product: ProductData;
  whatsappNumber: string;
  baseUrl: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);
  const { addItem, openCart } = useCart();

  const questionUrl = buildProductQuestionUrl(
    whatsappNumber,
    { title: product.title, slug: product.slug },
    baseUrl
  );

  const handleDirectWhatsApp = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/whatsapp-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ productSlug: product.slug, quantity: 1 }],
        }),
      });
      const data = (await res.json()) as OrderResult & { error?: string };
      if (!res.ok) {
        setError(data.error || 'Não foi possível gerar o pedido.');
        return;
      }
      setOrderResult(data);
    } catch {
      setError('Erro de conexão ao registrar pedido. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={submitting}
          onClick={handleDirectWhatsApp}
          data-testid="direct-whatsapp-order-button"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-menta px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-menta-hover disabled:opacity-60"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{submitting ? 'Gerando pedido...' : 'Pedir pelo WhatsApp'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            addItem(product);
            openCart();
          }}
          data-testid="product-add-to-cart"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-framboesa bg-white px-6 py-3 text-sm font-bold text-framboesa transition hover:bg-framboesa-claro"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Adicionar ao carrinho</span>
        </button>
      </div>

      <a
        href={questionUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="product-question-whatsapp"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-cacau-suave underline decoration-creme-borda underline-offset-4 transition hover:text-menta"
      >
        <MessageCircle className="h-4 w-4 text-menta" />
        <span>Tirar dúvida sobre este kit no WhatsApp</span>
      </a>

      <p className="text-xs leading-relaxed text-cacau-suave">
        Ao enviar o pedido, você declara ciência dos{' '}
        <Link href="/termos-de-uso" className="underline hover:text-framboesa">
          Termos de Uso
        </Link>
        , da{' '}
        <Link href="/politica-de-reembolso" className="underline hover:text-framboesa">
          Política de Reembolso (7 dias — CDC)
        </Link>{' '}
        e da{' '}
        <Link href="/politica-de-privacidade" className="underline hover:text-framboesa">
          Política de Privacidade
        </Link>
        .
      </p>

      {error && (
        <p className="rounded-2xl border border-framboesa/30 bg-framboesa-claro px-4 py-3 text-sm font-semibold text-framboesa">
          {error}
        </p>
      )}

      {orderResult && (
        <div
          data-testid="direct-order-confirmation"
          className="space-y-3 rounded-3xl border border-menta/30 bg-menta-claro p-5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-menta">
            <CheckCircle2 className="h-5 w-5" />
            <span>Pedido #{orderResult.orderCode} registrado!</span>
          </div>
          <pre className="whitespace-pre-wrap rounded-2xl bg-white p-3 font-sans text-xs leading-relaxed text-cacau">
            {orderResult.message}
          </pre>
          <a
            href={orderResult.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="whatsapp-confirm-link"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-menta px-5 py-2.5 text-sm font-bold text-white transition hover:bg-menta-hover"
          >
            <span>Abrir conversa no WhatsApp da Mit</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      )}
    </div>
  );
}
