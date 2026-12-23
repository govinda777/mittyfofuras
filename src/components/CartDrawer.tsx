'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatPriceBrl } from '@/domain/whatsapp-order';
import { useCart } from './CartContext';

interface OrderResult {
  orderCode: string;
  whatsappUrl: string;
  message: string;
  amountCents: number;
}

export function CartDrawer() {
  const { items, totalCents, isOpen, closeCart, updateQuantity, removeItem, clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);

  if (!isOpen) return null;

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/whatsapp-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ productSlug: i.productSlug, quantity: i.quantity })),
        }),
      });
      const data = (await res.json()) as OrderResult & { error?: string };
      if (!res.ok) {
        setError(data.error || 'Não foi possível gerar o pedido.');
        return;
      }
      setOrderResult(data);
    } catch {
      setError('Erro de conexão ao gerar pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-cacau/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de compras"
      data-testid="cart-drawer"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-creme shadow-2xl">
        <div className="flex items-center justify-between border-b border-creme-borda bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-framboesa" />
            <h2 className="font-serif text-lg font-semibold text-cacau">Seu carrinho</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setOrderResult(null);
              closeCart();
            }}
            aria-label="Fechar carrinho"
            className="flex h-10 w-10 items-center justify-center rounded-full text-cacau-suave hover:bg-creme-suave"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <ShoppingBag className="h-10 w-10 text-creme-borda" />
              <p className="mt-3 font-serif text-lg font-semibold text-cacau">
                Seu carrinho está vazio
              </p>
              <p className="mt-1 text-sm text-cacau-suave">
                Adicione kits digitais da vitrine para enviar seu pedido pelo WhatsApp.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.productSlug}
                  data-testid={`cart-item-${item.productSlug}`}
                  className="flex gap-3 rounded-2xl border border-creme-borda bg-white p-3"
                >
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-creme-suave">
                    <Image
                      src={item.previewUrl}
                      alt={item.titleSnapshot}
                      fill
                      unoptimized={item.previewUrl.endsWith('.svg')}
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-cacau">{item.titleSnapshot}</p>
                        <p className="text-xs font-semibold text-cacau-suave">
                          {formatPriceBrl(item.priceCentsSnapshot)}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remover ${item.titleSnapshot}`}
                        data-testid={`remove-item-${item.productSlug}`}
                        onClick={() => {
                          setOrderResult(null);
                          removeItem(item.productSlug);
                        }}
                        className="p-1 text-cacau-suave hover:text-framboesa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-creme-borda">
                        <button
                          type="button"
                          aria-label={`Diminuir quantidade de ${item.titleSnapshot}`}
                          onClick={() => {
                            setOrderResult(null);
                            updateQuantity(item.productSlug, item.quantity - 1);
                          }}
                          className="flex h-8 w-8 items-center justify-center text-cacau"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span
                          data-testid={`qty-${item.productSlug}`}
                          className="min-w-[24px] text-center text-xs font-bold text-cacau"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar quantidade de ${item.titleSnapshot}`}
                          data-testid={`inc-qty-${item.productSlug}`}
                          onClick={() => {
                            setOrderResult(null);
                            updateQuantity(item.productSlug, item.quantity + 1);
                          }}
                          className="flex h-8 w-8 items-center justify-center text-cacau"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-cacau">
                        {formatPriceBrl(item.priceCentsSnapshot * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p className="mt-4 rounded-2xl border border-framboesa/30 bg-framboesa-claro px-4 py-3 text-xs font-semibold text-framboesa">
              {error}
            </p>
          )}

          {orderResult && (
            <div
              data-testid="cart-order-confirmation"
              className="mt-4 space-y-3 rounded-2xl border border-menta/30 bg-menta-claro p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm font-bold text-menta">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pedido #{orderResult.orderCode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    setOrderResult(null);
                  }}
                  className="text-xs font-semibold text-cacau-suave underline"
                >
                  Limpar carrinho
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl bg-white p-3 font-sans text-xs leading-relaxed text-cacau">
                {orderResult.message}
              </pre>
              <a
                href={orderResult.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cart-whatsapp-confirm-link"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-menta px-4 py-2.5 text-sm font-bold text-white transition hover:bg-menta-hover"
              >
                <span>Abrir conversa no WhatsApp da Mit</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>

        <div className="border-t border-creme-borda bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-cacau-suave">Total estimado</span>
            <span data-testid="cart-total" className="font-serif text-2xl font-bold text-cacau">
              {formatPriceBrl(totalCents)}
            </span>
          </div>

          <button
            type="button"
            disabled={items.length === 0 || submitting}
            onClick={handleCheckout}
            data-testid="cart-checkout-whatsapp"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-menta px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-menta-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{submitting ? 'Gerando pedido...' : 'Finalizar pedido pelo WhatsApp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
