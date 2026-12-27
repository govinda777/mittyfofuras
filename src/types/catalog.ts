export interface SiteSettingsData {
  storeName: string;
  whatsappNumber: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  instagramUrl?: string;
  supportEmail: string;
  companyFooter: string;
  legalName?: string;
  cnpj?: string;
  physicalAddress?: string;
  serviceHours?: string;
}

export interface HomePageData {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  howItWorksSteps: { title: string; description: string }[];
  faqItems: { question: string; answer: string }[];
}

export interface CategoryData {
  id: string;
  title: string;
  slug: string;
  description: string;
  sortOrder: number;
  active: boolean;
}

export interface ProductPreviewImage {
  url: string;
  alt: string;
}

export interface ProductData {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  priceCents: number;
  formats: string[];
  previewImages: ProductPreviewImage[];
  featured: boolean;
  active: boolean;
}

export interface LegalPageData {
  slug: string;
  title: string;
  updatedLabel: string;
  sections: { heading: string; content: string }[];
}

export interface CartItem {
  productId: string;
  productSlug: string;
  titleSnapshot: string;
  priceCentsSnapshot: number;
  quantity: number;
  previewUrl: string;
}

export interface WhatsAppOrderItemSnapshot {
  sanityProductId: string;
  productSlug: string;
  productTitleSnapshot: string;
  unitAmountCents: number;
  quantity: number;
}

export interface WhatsAppOrderRecord {
  id: string;
  orderCode: string;
  channel: 'whatsapp';
  status: 'whatsapp_initiated';
  amountCents: number;
  currency: 'BRL';
  whatsappUrl: string;
  message: string;
  items: WhatsAppOrderItemSnapshot[];
  createdAt: string;
}
