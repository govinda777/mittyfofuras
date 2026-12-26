import { NextResponse } from 'next/server';
import {
  buildWhatsAppUrl,
  formatWhatsAppOrderMessage,
} from '@/domain/whatsapp-order';
import { generateOrderCode, saveWhatsAppOrder } from '@/lib/orders-store';
import { fetchProducts, fetchSiteSettings } from '@/lib/sanity';
import type { WhatsAppOrderItemSnapshot, WhatsAppOrderRecord } from '@/types/catalog';

interface CheckoutRequestItem {
  productSlug?: string;
  quantity?: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { items?: CheckoutRequestItem[] };
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: 'Selecione ao menos 1 produto para gerar o pedido.' },
        { status: 400 }
      );
    }

    const [catalog, settings] = await Promise.all([fetchProducts(), fetchSiteSettings()]);
    const catalogBySlug = new Map(catalog.map((p) => [p.slug, p]));

    // Produtos digitais são únicos por pedido (quantidade sempre = 1) e preço vem sempre do servidor
    const uniqueSlugs = new Set<string>();
    for (const item of rawItems) {
      const slug = typeof item.productSlug === 'string' ? item.productSlug.trim() : '';
      if (!slug || !catalogBySlug.has(slug)) {
        return NextResponse.json(
          { error: `Produto inválido ou indisponível: ${slug || '(vazio)'}` },
          { status: 400 }
        );
      }
      uniqueSlugs.add(slug);
    }

    const snapshots: WhatsAppOrderItemSnapshot[] = [];
    let amountCents = 0;

    for (const slug of uniqueSlugs) {
      const product = catalogBySlug.get(slug)!;
      amountCents += product.priceCents;
      snapshots.push({
        sanityProductId: product.id,
        productSlug: product.slug,
        productTitleSnapshot: product.title,
        unitAmountCents: product.priceCents,
        quantity: 1,
      });
    }

    const orderCode = generateOrderCode();
    const baseUrl = settings.canonicalUrl || 'https://mittyfofuras.com.br';
    const message = formatWhatsAppOrderMessage({
      orderCode,
      baseUrl,
      items: snapshots.map((s) => ({
        title: s.productTitleSnapshot,
        slug: s.productSlug,
        quantity: s.quantity,
        unitPriceCents: s.unitAmountCents,
      })),
    });
    const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, message);

    const record: WhatsAppOrderRecord = {
      id: crypto.randomUUID(),
      orderCode,
      channel: 'whatsapp',
      status: 'whatsapp_initiated',
      amountCents,
      currency: 'BRL',
      whatsappUrl,
      message,
      items: snapshots,
      createdAt: new Date().toISOString(),
    };

    await saveWhatsAppOrder(record);

    return NextResponse.json(
      {
        orderCode: record.orderCode,
        status: record.status,
        amountCents: record.amountCents,
        currency: record.currency,
        items: record.items,
        message: record.message,
        whatsappUrl: record.whatsappUrl,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Não foi possível processar o pedido no momento.' },
      { status: 500 }
    );
  }
}
