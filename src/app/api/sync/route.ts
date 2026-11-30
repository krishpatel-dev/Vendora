import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

function isLiveSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes('placeholder') &&
      !url.includes('your-project.supabase.co') &&
      !url.includes('demo.supabase.co') &&
      !key.startsWith('your-') &&
      key !== 'demo-service-key' &&
      key !== 'placeholder-key'
  );
}

export async function POST(req: NextRequest) {
  try {
    const { operation } = await req.json();

    if (!operation || !operation.idempotency_key) {
      return NextResponse.json(
        { error: 'Valid operation with idempotency_key is required' },
        { status: 400 }
      );
    }

    if (!isLiveSupabaseConfigured()) {
      return NextResponse.json({
        success: true,
        idempotency_key: operation.idempotency_key,
        status: 'synced',
        mode: 'local',
        synced_at: new Date().toISOString(),
      });
    }

    // Deduplicate against pending_operations table in Supabase when configured
    const { data: existingOp } = await supabaseAdmin
      .from('pending_operations')
      .select('id, status')
      .eq('idempotency_key', operation.idempotency_key)
      .maybeSingle();

    if (existingOp?.status === 'synced') {
      return NextResponse.json({
        success: true,
        deduplicated: true,
        idempotency_key: operation.idempotency_key,
        status: 'synced',
        synced_at: new Date().toISOString(),
      });
    }

    await supabaseAdmin.from('pending_operations').upsert(
      {
        business_id: operation.business_id,
        idempotency_key: operation.idempotency_key,
        operation_type: operation.operation_type,
        payload: operation.payload || {},
        status: 'synced',
        synced_at: new Date().toISOString(),
      },
      { onConflict: 'idempotency_key' }
    );

    return NextResponse.json({
      success: true,
      idempotency_key: operation.idempotency_key,
      status: 'synced',
      mode: 'supabase',
      synced_at: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
