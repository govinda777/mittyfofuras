export interface WhatsAppOrderMessageItem {
  title: string;
  slug: string;
  quantity: number;
  unitPriceCents: number;
}

export function formatPriceBrl(priceCents: number): string {
  const value = priceCents / 100;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 ? digits : '5511953194227';
}

export function formatWhatsAppOrderMessage(input: {
  orderCode?: string;
  items: WhatsAppOrderMessageItem[];
  baseUrl: string;
}): string {
  const cleanBase = input.baseUrl.replace(/\/$/, '');
  const header = input.orderCode
    ? `Olá, Mit! Gostaria de confirmar o pedido #${input.orderCode} pelo site mittyfofuras:`
    : 'Olá, Mit! Gostaria de fazer um pedido pelo site mittyfofuras:';

  let totalCents = 0;
  const itemLines = input.items.map((item) => {
    const subtotalCents = item.unitPriceCents * item.quantity;
    totalCents += subtotalCents;
    const productUrl = `${cleanBase}/produto/${item.slug}`;
    return `• ${item.quantity}x ${item.title} (${item.slug}) — ${formatPriceBrl(subtotalCents)}\n  ${productUrl}`;
  });

  return [
    header,
    '',
    ...itemLines,
    '',
    `Total: ${formatPriceBrl(totalCents)}`,
    '',
    'Pode me confirmar os dados para pagamento?',
  ].join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = sanitizeWhatsAppNumber(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductQuestionUrl(
  whatsappNumber: string,
  product: { title: string; slug: string },
  baseUrl: string
): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const message = [
    `Olá, Mit! Tenho uma dúvida sobre o produto "${product.title}" (${product.slug}):`,
    `${cleanBase}/produto/${product.slug}`,
  ].join('\n');
  return buildWhatsAppUrl(whatsappNumber, message);
}

export function buildGeneralQuestionUrl(whatsappNumber: string): string {
  return buildWhatsAppUrl(
    whatsappNumber,
    'Olá, Mit! Vim pelo site mittyfofuras e gostaria de tirar uma dúvida.'
  );
}
