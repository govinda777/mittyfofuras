import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { fetchLegalPage } from '@/lib/sanity';

export const metadata: Metadata = {
  title: 'Política de Privacidade (LGPD) | Mittyfofuras Papelaria Digital',
  description:
    'Como a Mittyfofuras Papelaria Digital trata seus dados pessoais conforme a LGPD (Lei nº 13.709/2018).',
};

export default async function PrivacyPolicyPage() {
  const page = await fetchLegalPage('politica-de-privacidade');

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
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-menta">
            <ShieldCheck className="h-4 w-4" />
            Conformidade LGPD · Lei nº 13.709/2018
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="space-y-6 rounded-3xl border border-creme-borda bg-white p-6 shadow-sm sm:p-10">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-cacau">
              {page?.title || 'Política de Privacidade (LGPD)'}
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
