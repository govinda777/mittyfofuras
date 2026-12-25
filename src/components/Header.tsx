'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useCart } from './CartContext';
import { buildGeneralQuestionUrl } from '@/domain/whatsapp-order';

export function Header({ whatsappNumber }: { whatsappNumber: string }) {
  const { totalItems, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const whatsappUrl = buildGeneralQuestionUrl(whatsappNumber);

  return (
    <header className="sticky top-0 z-40 border-b border-creme-borda bg-creme/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-cacau">
          <Image
            src="/images/logo-mitty.png"
            alt="Logo Mitty Fofuras em Papel"
            width={44}
            height={44}
            priority
            className="h-11 w-11 rounded-full object-cover shadow-sm"
          />
          <div className="leading-tight">
            <span className="block font-serif text-xl font-semibold tracking-tight">
              mittyfofuras
            </span>
            <span className="hidden text-[11px] font-semibold text-cacau-suave sm:block">
              Fofuras em Papel
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-semibold text-cacau-suave md:flex">
          <Link href="/#vitrine" className="transition hover:text-framboesa">
            Vitrine
          </Link>
          <Link href="/#como-funciona" className="transition hover:text-framboesa">
            Como funciona
          </Link>
          <Link href="/#duvidas" className="transition hover:text-framboesa">
            Dúvidas
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-menta/30 bg-menta-claro px-3.5 py-2 text-xs font-bold text-menta transition hover:bg-menta hover:text-white sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={openCart}
            aria-label="Abrir carrinho"
            data-testid="open-cart-button"
            className="relative inline-flex min-h-[44px] items-center gap-2 rounded-full border border-creme-borda bg-white px-4 py-2 text-sm font-bold text-cacau shadow-sm transition hover:border-framboesa/40 hover:text-framboesa"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Carrinho</span>
            <span
              data-testid="cart-badge"
              className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-framboesa px-1.5 text-xs font-bold text-white"
            >
              {totalItems}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Abrir menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-creme-borda bg-white text-cacau md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-menu"
          className="border-t border-creme-borda bg-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3 text-sm font-semibold text-cacau">
            <Link
              href="/#vitrine"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-creme-suave"
            >
              Vitrine
            </Link>
            <Link
              href="/#como-funciona"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-creme-suave"
            >
              Como funciona
            </Link>
            <Link
              href="/#duvidas"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-creme-suave"
            >
              Dúvidas
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-menta px-4 py-3 text-sm font-bold text-white"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Falar no WhatsApp</span>
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
