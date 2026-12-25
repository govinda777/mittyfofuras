import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { fetchLegalPage, fetchSiteSettings } from '@/lib/sanity';

export const metadata: Metadata = {
  title: 'Termos de Uso e Licença Digital | mittyfofuras',
  description: 'Termos de uso, pedidos pelo WhatsApp e licença dos arquivos digitais mittyfofuras.',
};

export default async function TermsPage() {
  const [page, settings] = await Promise.all([
    fetchLegalPage('termos-de-uso'),
    fetchSiteSettings(),
  ]);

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
            <FileText className="h-4 w-4" />
            {settings.storeName}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="space-y-6 rounded-3xl border border-creme-borda bg-white p-6 shadow-sm sm:p-10">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-cacau">
              {page?.title || 'Termos de Uso'}
            </h1>
            {page?.updatedLabel && (
              <p className="mt-2 text-xs text-cacau-suave">
                Última atualização: {page.updatedLabel}
              </p>
            )}
          </div>

          {(page?.sections ?? []).map((sec) => (
            <section key={sec.heading} className="space-y-2 text-sm leading-relaxed text-cacau-suave">
              <h2 className="font-serif text-lg font-semibold text-cacau">{sec.heading}</h2>
              <p>{sec.content}</p>
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
