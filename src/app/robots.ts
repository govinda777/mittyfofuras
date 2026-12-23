import type { MetadataRoute } from 'next';

const BASE_URL = (process.env.PUBLIC_APP_URL || 'https://mityfofuras.com.br').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/produto/', '/termos-de-uso', '/politica-de-privacidade'],
        disallow: ['/api/', '/studio'],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
