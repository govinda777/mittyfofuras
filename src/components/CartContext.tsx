'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, ProductData } from '@/types/catalog';

const STORAGE_KEY = 'mittyfofuras_cart_v0';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalCents: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: ProductData, quantity?: number) => void;
  updateQuantity: (productSlug: string, quantity: number) => void;
  removeItem: (productSlug: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  catalogProducts,
}: {
  children: React.ReactNode;
  catalogProducts: ProductData[];
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Hidrata do localStorage e revalida preços/disponibilidade contra o catálogo atual do Sanity
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: CartItem[] };
        const storedItems = Array.isArray(parsed?.items) ? parsed.items : [];
        const bySlug = new Map(catalogProducts.map((p) => [p.slug, p]));
        const revalidated: CartItem[] = [];
        for (const item of storedItems) {
          const fresh = bySlug.get(item.productSlug);
          if (!fresh || !fresh.active) continue;
          revalidated.push({
            productId: fresh.id,
            productSlug: fresh.slug,
            titleSnapshot: fresh.title,
            priceCentsSnapshot: fresh.priceCents,
            quantity: Math.max(1, Math.min(50, Math.floor(item.quantity || 1))),
            previewUrl: fresh.previewImages[0]?.url || '/images/produtos/kit-pascoa-fofo.svg',
          });
        }
        setItems(revalidated);
      }
    } catch {
      // Ignora localStorage corrompido
    } finally {
      setHydrated(true);
    }
  }, [catalogProducts]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ updatedAt: new Date().toISOString(), items })
      );
    } catch {
      // Ignora erro de quota
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: ProductData, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));
    setItems((prev) => {
      const existing = prev.find((i) => i.productSlug === product.slug);
      if (existing) {
        return prev.map((i) =>
          i.productSlug === product.slug
            ? {
                ...i,
                titleSnapshot: product.title,
                priceCentsSnapshot: product.priceCents,
                quantity: Math.min(50, i.quantity + safeQty),
              }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productSlug: product.slug,
          titleSnapshot: product.title,
          priceCentsSnapshot: product.priceCents,
          quantity: safeQty,
          previewUrl: product.previewImages[0]?.url || '/images/produtos/kit-pascoa-fofo.svg',
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productSlug: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productSlug !== productSlug));
      return;
    }
    const safeQty = Math.min(50, Math.floor(quantity));
    setItems((prev) =>
      prev.map((i) => (i.productSlug === productSlug ? { ...i, quantity: safeQty } : i))
    );
  }, []);

  const removeItem = useCallback((productSlug: string) => {
    setItems((prev) => prev.filter((i) => i.productSlug !== productSlug));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(() => items.reduce((acc, i) => acc + i.quantity, 0), [items]);
  const totalCents = useMemo(
    () => items.reduce((acc, i) => acc + i.priceCentsSnapshot * i.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      totalCents,
      isOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalItems,
      totalCents,
      isOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart deve ser usado dentro de CartProvider');
  }
  return ctx;
}
