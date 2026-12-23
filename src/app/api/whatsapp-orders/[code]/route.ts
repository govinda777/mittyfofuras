import { NextResponse } from 'next/server';
import { findWhatsAppOrderByCode } from '@/lib/orders-store';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const order = await findWhatsAppOrderByCode(code);
  if (!order) {
    return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
  }
  return NextResponse.json(order, { status: 200 });
}
