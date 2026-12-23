import type { Metadata } from 'next';
import { Fraunces, Nunito } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/components/CartContext';
import { CartDrawer } from '@/components/CartDrawer';
import { FloatingWhatsApp } from '@/components/FloatingWhatsApp';
import { fetchProducts, fetchSiteSettings } from '@/lib/sanity';

const nunito = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();
  return {
    title: settings.seoTitle,
    description: settings.seoDescription,
    alternates: {
      canonical: settings.canonicalUrl,
    },
    openGraph: {
      title: settings.seoTitle,
      description: settings.seoDescription,
      url: settings.canonicalUrl,
      siteName: settings.storeName,
      locale: 'pt_BR',
      type: 'website',
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, products] = await Promise.all([fetchSiteSettings(), fetchProducts()]);

  return (
    <html lang="pt-BR" className={`${nunito.variable} ${fraunces.variable}`}>
      <body className="font-sans bg-creme text-cacau antialiased">
        <CartProvider catalogProducts={products}>
          {children}
          <CartDrawer />
          <FloatingWhatsApp whatsappNumber={settings.whatsappNumber} />
        </CartProvider>
      </body>
    </html>
  );
}
