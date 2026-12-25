import { NextResponse } from 'next/server';
import { getOrdersDbMode } from '@/lib/orders-store';
import { isSanityConfigured } from '@/lib/sanity';

export async function GET() {
  const dbMode = await getOrdersDbMode();
  return NextResponse.json(
    {
      status: 'ok',
      service: 'mittyfofuras',
      version: 'v0',
      sanityConfigured: isSanityConfigured,
      dbMode,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
