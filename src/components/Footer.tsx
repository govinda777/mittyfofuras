import Image from 'next/image';
import Link from 'next/link';
import type { SiteSettingsData } from '@/types/catalog';

export function Footer({ settings }: { settings: SiteSettingsData }) {
  return (
    <footer className="border-t border-creme-borda bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Image
            src="/images/logo-mitty.png"
            alt="Logo Mitty Fofuras em Papel"
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-cover shadow-sm"
          />
          <div>
            <span className="font-serif text-lg font-semibold text-cacau">
              {settings.storeName}
            </span>
            <p className="mt-0.5 text-xs text-cacau-suave">{settings.companyFooter}</p>
          </div>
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
