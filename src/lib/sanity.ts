import seedData from '../../sanity/seed/default-content.json';
import { apiVersion, dataset, projectId } from '../../sanity/env';
import type {
  CategoryData,
  HomePageData,
  LegalPageData,
  ProductData,
  SiteSettingsData,
} from '@/types/catalog';

export const isSanityConfigured = Boolean(projectId);

async function sanityFetch<T>(query: string, params?: Record<string, string>): Promise<T | null> {
  if (!isSanityConfigured) return null;
  const search = new URLSearchParams({ query });
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      search.set(`$${k}`, JSON.stringify(v));
    }
  }
  const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?${search.toString()}`;
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) return null;
  const json = (await res.json()) as { result?: T };
  return json.result ?? null;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  storeName: seedData.siteSettings.storeName,
  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || seedData.siteSettings.whatsappNumber,
  seoTitle: seedData.siteSettings.seoTitle,
  seoDescription: seedData.siteSettings.seoDescription,
  canonicalUrl: process.env.PUBLIC_APP_URL || seedData.siteSettings.canonicalUrl,
  instagramUrl: seedData.siteSettings.instagramUrl,
  supportEmail: process.env.NEXT_PUBLIC_DPO_EMAIL || seedData.siteSettings.supportEmail,
  companyFooter: seedData.siteSettings.companyFooter,
  legalName: seedData.siteSettings.legalName,
  cnpj: seedData.siteSettings.cnpj,
  physicalAddress: seedData.siteSettings.physicalAddress,
  serviceHours: seedData.siteSettings.serviceHours,
};

export const DEFAULT_HOME_PAGE: HomePageData = {
  heroBadge: seedData.homePage.heroBadge,
  heroTitle: seedData.homePage.heroTitle,
  heroSubtitle: seedData.homePage.heroSubtitle,
  heroCtaLabel: seedData.homePage.heroCtaLabel,
  howItWorksSteps: seedData.homePage.howItWorksSteps,
  faqItems: seedData.homePage.faqItems,
};

export const DEFAULT_CATEGORIES: CategoryData[] = seedData.categories.map((c) => ({
  id: c._id,
  title: c.title,
  slug: c.slug,
  description: c.description,
  sortOrder: c.sortOrder,
  active: c.active,
}));

export const DEFAULT_PRODUCTS: ProductData[] = seedData.products.map((p) => ({
  id: p._id,
  title: p.title,
  slug: p.slug,
  categoryId: p.categoryId,
  categorySlug: p.categorySlug,
  shortDescription: p.shortDescription,
  description: p.description,
  priceCents: p.priceCents,
  formats: p.formats,
  previewImages: p.previewImages,
  featured: p.featured,
  active: p.active,
}));

export const DEFAULT_LEGAL_PAGES: Record<string, LegalPageData> = {
  'termos-de-uso': {
    slug: seedData.legalPages['termos-de-uso'].slug,
    title: seedData.legalPages['termos-de-uso'].title,
    updatedLabel: seedData.legalPages['termos-de-uso'].updatedLabel,
    sections: seedData.legalPages['termos-de-uso'].sections,
  },
  'politica-de-privacidade': {
    slug: seedData.legalPages['politica-de-privacidade'].slug,
    title: seedData.legalPages['politica-de-privacidade'].title,
    updatedLabel: seedData.legalPages['politica-de-privacidade'].updatedLabel,
    sections: seedData.legalPages['politica-de-privacidade'].sections,
  },
  'politica-de-reembolso': {
    slug: seedData.legalPages['politica-de-reembolso'].slug,
    title: seedData.legalPages['politica-de-reembolso'].title,
    updatedLabel: seedData.legalPages['politica-de-reembolso'].updatedLabel,
    sections: seedData.legalPages['politica-de-reembolso'].sections,
  },
};

export async function fetchSiteSettings(): Promise<SiteSettingsData> {
  if (!isSanityConfigured) return DEFAULT_SITE_SETTINGS;
  try {
    const query = `*[_type == "siteSettings" && _id == "siteSettings"][0]{
      storeName, whatsappNumber, seoTitle, seoDescription,
      canonicalUrl, instagramUrl, supportEmail, companyFooter,
      legalName, cnpj, physicalAddress, serviceHours
    }`;
    const doc = await sanityFetch<Partial<SiteSettingsData>>(query);
    if (!doc) return DEFAULT_SITE_SETTINGS;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...doc,
      whatsappNumber: doc.whatsappNumber || DEFAULT_SITE_SETTINGS.whatsappNumber,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchHomePage(): Promise<HomePageData> {
  if (!isSanityConfigured) return DEFAULT_HOME_PAGE;
  try {
    const query = `*[_type == "homePage" && _id == "homePage"][0]{
      heroBadge, heroTitle, heroSubtitle, heroCtaLabel,
      howItWorksSteps[]{ title, description },
      faqItems[]{ question, answer }
    }`;
    const doc = await sanityFetch<Partial<HomePageData>>(query);
    if (!doc) return DEFAULT_HOME_PAGE;
    return {
      ...DEFAULT_HOME_PAGE,
      ...doc,
      howItWorksSteps:
        Array.isArray(doc.howItWorksSteps) && doc.howItWorksSteps.length > 0
          ? doc.howItWorksSteps
          : DEFAULT_HOME_PAGE.howItWorksSteps,
      faqItems:
        Array.isArray(doc.faqItems) && doc.faqItems.length > 0
          ? doc.faqItems
          : DEFAULT_HOME_PAGE.faqItems,
    };
  } catch {
    return DEFAULT_HOME_PAGE;
  }
}

export async function fetchCategories(): Promise<CategoryData[]> {
  if (!isSanityConfigured) {
    return DEFAULT_CATEGORIES.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder);
  }
  try {
    const query = `*[_type == "category" && active == true] | order(sortOrder asc){
      "id": _id, title, "slug": slug.current, description, sortOrder, active
    }`;
    const rows = await sanityFetch<CategoryData[]>(query);
    return rows && rows.length > 0 ? rows : DEFAULT_CATEGORIES.filter((c) => c.active);
  } catch {
    return DEFAULT_CATEGORIES.filter((c) => c.active);
  }
}

export async function fetchProducts(): Promise<ProductData[]> {
  if (!isSanityConfigured) {
    return DEFAULT_PRODUCTS.filter((p) => p.active);
  }
  try {
    const query = `*[_type == "product" && active == true] | order(featured desc, title asc){
      "id": _id,
      title,
      "slug": slug.current,
      "categoryId": category->_id,
      "categorySlug": category->slug.current,
      shortDescription,
      description,
      priceCents,
      formats,
      "coverImage": select(defined(coverImage.asset) => { "url": coverImage.asset->url, "alt": coalesce(coverImage.alt, title) }, null),
      "previewImages": previewImages[]{ "url": asset->url, "alt": coalesce(alt, ^.title) },
      featured,
      active
    }`;
    const rows = await sanityFetch<
      (ProductData & { coverImage?: { url: string; alt: string } | null })[]
    >(query);
    if (!rows || rows.length === 0) return DEFAULT_PRODUCTS.filter((p) => p.active);
    return rows.map((p) => {
      const gallery = Array.isArray(p.previewImages)
        ? p.previewImages.filter((img) => Boolean(img?.url))
        : [];
      const combined = [
        ...(p.coverImage?.url ? [p.coverImage] : []),
        ...gallery.filter((img) => img.url !== p.coverImage?.url),
      ];
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        categoryId: p.categoryId,
        categorySlug: p.categorySlug,
        shortDescription: p.shortDescription,
        description: p.description,
        priceCents: p.priceCents,
        formats: Array.isArray(p.formats) ? p.formats : [],
        previewImages:
          combined.length > 0
            ? combined
            : [{ url: '/images/produtos/kit-pascoa-fofo.svg', alt: p.title }],
        featured: p.featured,
        active: p.active,
      };
    });
  } catch {
    return DEFAULT_PRODUCTS.filter((p) => p.active);
  }
}

export async function fetchProductBySlug(slug: string): Promise<ProductData | null> {
  const products = await fetchProducts();
  return products.find((p) => p.slug === slug && p.active) ?? null;
}

export async function fetchLegalPage(slug: string): Promise<LegalPageData | null> {
  const fallback = DEFAULT_LEGAL_PAGES[slug] ?? null;
  if (!isSanityConfigured) return fallback;
  try {
    const query = `*[_type == "legalPage" && slug.current == $slug][0]{
      "slug": slug.current, title, updatedLabel, sections[]{ heading, content }
    }`;
    const doc = await sanityFetch<LegalPageData>(query, { slug });
    return doc ?? fallback;
  } catch {
    return fallback;
  }
}
