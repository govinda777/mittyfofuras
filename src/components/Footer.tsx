import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import type { SiteSettingsData } from '@/types/catalog';

export function Footer({ settings }: { settings: SiteSettingsData }) {
  return (
    <footer className="border-t border-creme-borda bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-cacau">
            <Sparkles className="h-4 w-4 text-framboesa" />
            <span className="font-serif text-lg font-semibold">{settings.storeName}</span>
          </div>
          <p className="mt-1 text-xs text-cacau-suave">{settings.companyFooter}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-cacau-suave">
          <Link href="/termos-de-uso" className="hover:text-framboesa">
            Termos de Uso
          </Link>
          <Link href="/politica-de-privacidade" className="hover:text-framboesa">
            Política de Privacidade (LGPD)
          </Link>
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-framboesa"
            >
              Instagram
            </a>
          )}
          <Link href="/studio" className="hover:text-framboesa">
            Painel Editorial
          </Link>
        </div>
      </div>
    </footer>
  );
}
