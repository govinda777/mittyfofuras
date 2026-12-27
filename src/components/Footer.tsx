import Image from 'next/image';
import Link from 'next/link';
import type { SiteSettingsData } from '@/types/catalog';
import { LoadingPlaceholderSvg } from './LoadingPlaceholderSvg';

export function Footer({ settings }: { settings: SiteSettingsData }) {
  const displayLegalName = settings.legalName?.trim() || 'Mittyfofuras Papelaria Digital';
  const cnpj = settings.cnpj?.trim();
  const physicalAddress = settings.physicalAddress?.trim();
  const serviceHours = settings.serviceHours?.trim();

  return (
    <footer className="border-t border-creme-borda bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-3">
          <Image
            src="/images/logo-mitty.png"
            alt="Logo Mitty Fofuras em Papel"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-full object-cover shadow-sm"
          />
          <div className="space-y-1.5">
            <div>
              <span className="font-serif text-lg font-semibold text-cacau">
                {displayLegalName}
              </span>
              <p className="mt-0.5 text-xs text-cacau-suave">{settings.companyFooter}</p>
            </div>

            <div className="space-y-1 pt-1 text-[11px] leading-relaxed text-cacau-suave">
              <p className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-cacau">CNPJ:</span>
                {cnpj ? (
                  <span>{cnpj}</span>
                ) : (
                  <LoadingPlaceholderSvg width={132} height={11} label="CNPJ em atualização" />
                )}
              </p>
              <p className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-cacau">Endereço:</span>
                {physicalAddress ? (
                  <span>{physicalAddress}</span>
                ) : (
                  <LoadingPlaceholderSvg
                    width={196}
                    height={11}
                    label="Endereço físico em atualização"
                  />
                )}
              </p>
              <p>
                <span className="font-semibold text-cacau">Atendimento:</span>{' '}
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="underline decoration-creme-borda underline-offset-2 hover:text-framboesa"
                >
                  {settings.supportEmail}
                </a>
                {serviceHours ? ` · ${serviceHours}` : ''}
              </p>
            </div>
          </div>
        </div>

        <nav
          aria-label="Links institucionais e legais"
          className="flex flex-wrap items-center gap-4 text-xs font-semibold text-cacau-suave md:justify-end"
        >
          <Link href="/termos-de-uso" className="hover:text-framboesa">
            Termos de Uso
          </Link>
          <Link href="/politica-de-reembolso" className="hover:text-framboesa">
            Política de Reembolso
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
        </nav>
      </div>
    </footer>
  );
}
