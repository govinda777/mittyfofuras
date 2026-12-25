import type { WhatsAppOrderRecord } from '@/types/catalog';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results?: T[] }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

const globalForOrders = globalThis as typeof globalThis & {
  __mittyfofurasOrdersStore?: Map<string, WhatsAppOrderRecord>;
};

function getMemoryStore(): Map<string, WhatsAppOrderRecord> {
  if (!globalForOrders.__mittyfofurasOrdersStore) {
    globalForOrders.__mittyfofurasOrdersStore = new Map<string, WhatsAppOrderRecord>();
  }
  return globalForOrders.__mittyfofurasOrdersStore;
}

async function getD1Binding(): Promise<D1DatabaseLike | null> {
  try {
    const cf = await import('@opennextjs/cloudflare');
    const ctx = await cf.getCloudflareContext({ async: true });
    const env = ctx?.env as Record<string, unknown> | undefined;
    const db = env?.DB as D1DatabaseLike | undefined;
    if (db && typeof db.prepare === 'function' && typeof db.batch === 'function') {
      return db;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getOrdersDbMode(): Promise<'d1' | 'memory'> {
  const db = await getD1Binding();
  return db ? 'd1' : 'memory';
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `MIT-${num}`;
}

export async function saveWhatsAppOrder(record: WhatsAppOrderRecord): Promise<void> {
  const db = await getD1Binding();
  if (!db) {
    getMemoryStore().set(record.orderCode, record);
    return;
  }

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO orders (id, order_code, channel, status, amount_cents, currency, whatsapp_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        record.id,
        record.orderCode,
        record.channel,
        record.status,
        record.amountCents,
        record.currency,
        record.whatsappUrl,
        record.createdAt
      ),
  ];

  for (const item of record.items) {
    statements.push(
      db
        .prepare(
          `INSERT INTO order_items (id, order_id, sanity_product_id, product_slug, product_title_snapshot, unit_amount_cents, quantity, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          crypto.randomUUID(),
          record.id,
          item.sanityProductId,
          item.productSlug,
          item.productTitleSnapshot,
          item.unitAmountCents,
          item.quantity,
          record.createdAt
        )
    );
  }

  await db.batch(statements);
}

export async function findWhatsAppOrderByCode(
  orderCode: string
): Promise<WhatsAppOrderRecord | null> {
  const db = await getD1Binding();
  if (!db) {
    return getMemoryStore().get(orderCode) ?? null;
  }

  const orderRow = await db
    .prepare(
      `SELECT id, order_code, channel, status, amount_cents, currency, whatsapp_url, created_at
       FROM orders WHERE order_code = ?`
    )
    .bind(orderCode)
    .first<{
      id: string;
      order_code: string;
      channel: 'whatsapp';
      status: 'whatsapp_initiated';
      amount_cents: number;
      currency: 'BRL';
      whatsapp_url: string;
      created_at: string;
    }>();

  if (!orderRow) return null;

  const itemsRes = await db
    .prepare(
      `SELECT sanity_product_id, product_slug, product_title_snapshot, unit_amount_cents, quantity
       FROM order_items WHERE order_id = ?`
    )
    .bind(orderRow.id)
    .all<{
      sanity_product_id: string;
      product_slug: string;
      product_title_snapshot: string;
      unit_amount_cents: number;
      quantity: number;
    }>();

  return {
    id: orderRow.id,
    orderCode: orderRow.order_code,
    channel: orderRow.channel,
    status: orderRow.status,
    amountCents: orderRow.amount_cents,
    currency: orderRow.currency,
    whatsappUrl: orderRow.whatsapp_url,
    message: '',
    createdAt: orderRow.created_at,
    items: (itemsRes.results ?? []).map((r) => ({
      sanityProductId: r.sanity_product_id,
      productSlug: r.product_slug,
      productTitleSnapshot: r.product_title_snapshot,
      unitAmountCents: r.unit_amount_cents,
      quantity: r.quantity,
    })),
  };
}
