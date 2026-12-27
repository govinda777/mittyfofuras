import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { LoadingPlaceholderSvg } from '@/components/LoadingPlaceholderSvg';
import { fetchLegalPage, fetchSiteSettings } from '@/lib/sanity';

export const metadata: Metadata = {
  title: 'Política de Trocas, Devoluções e Reembolsos | Mittyfofuras Papelaria Digital',
  description:
    'Regras de direito de arrependimento (7 dias — CDC), garantia legal contra arquivos corrompidos, estornos via Pix e cartão e cancelamento de assinaturas.',
};

export default async function RefundPolicyPage() {
  const [page, settings] = await Promise.all([
    fetchLegalPage('politica-de-reembolso'),
    fetchSiteSettings(),
  ]);

  const displayLegalName = settings.legalName?.trim() || 'Mittyfofuras Papelaria Digital';
  const cnpj = settings.cnpj?.trim();
  const physicalAddress = settings.physicalAddress?.trim();

  return (
    <div className="min-h-screen bg-creme text-cacau">
      <header className="border-b border-creme-borda bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-creme-borda px-3 py-1.5 text-xs font-bold text-cacau-suave hover:bg-creme"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar à vitrine
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-framboesa">
            <RotateCcw className="h-4 w-4" />
            CDC · Decreto nº 7.962/2013
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="space-y-6 rounded-3xl border border-creme-borda bg-white p-6 shadow-sm sm:p-10">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-cacau">
              {page?.title || 'Política de Trocas, Devoluções, Cancelamentos e Reembolsos'}
            </h1>
            {page?.updatedLabel && (
              <p className="mt-2 text-xs text-cacau-suave">
                Última atualização: {page.updatedLabel}
              </p>
            )}
          </div>

          <div className="space-y-1.5 rounded-2xl border border-creme-borda bg-creme/60 p-4 text-xs leading-relaxed text-cacau-suave">
            <p>
              <span className="font-semibold text-cacau">Fornecedor:</span> {displayLegalName} (MEI)
            </p>
            <p className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-cacau">CNPJ:</span>
              {cnpj ? (
                <span>{cnpj}</span>
              ) : (
                <LoadingPlaceholderSvg width={132} height={11} label="CNPJ em atualização" />
              )}
            </p>
            <p className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-cacau">Endereço físico:</span>
              {physicalAddress ? (
                <span>{physicalAddress}</span>
              ) : (
                <LoadingPlaceholderSvg
                  width={210}
                  height={11}
                  label="Endereço físico em atualização"
                />
              )}
            </p>
            <p>
              <span className="font-semibold text-cacau">Canais de cancelamento e suporte:</span>{' '}
              <a
                href={`mailto:${settings.supportEmail}`}
                className="underline decoration-creme-borda underline-offset-2 hover:text-framboesa"
              >
                {settings.supportEmail}
              </a>
              {settings.serviceHours ? ` · ${settings.serviceHours}` : ''}
            </p>
          </div>

          {(page?.sections ?? []).map((sec) => (
            <section
              key={sec.heading}
              className="space-y-2 text-sm leading-relaxed text-cacau-suave"
            >
              <h2 className="font-serif text-lg font-semibold text-cacau">{sec.heading}</h2>
              <p>{sec.content}</p>
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
