import { NextRequest, NextResponse } from 'next/server';
import { analyzeCommandWithHybridProviders } from '@/lib/assistant/providers';
import { StoreNluContext } from '@/lib/assistant/nluEngine';

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const language = (body?.language === 'hi' || body?.language === 'gu' ? body.language : 'en') as
      | 'en'
      | 'hi'
      | 'gu';
    const rawContext = body?.context || {};

    if (!text) {
      return NextResponse.json({ error: 'Transcript text is required' }, { status: 400 });
    }

    const context: StoreNluContext = {
      customers: Array.isArray(rawContext.customers) ? rawContext.customers : [],
      products: Array.isArray(rawContext.products) ? rawContext.products : [],
      sales: Array.isArray(rawContext.sales) ? rawContext.sales : [],
      expenses: Array.isArray(rawContext.expenses) ? rawContext.expenses : [],
      transactions: Array.isArray(rawContext.transactions) ? rawContext.transactions : [],
      preferredLanguage: language,
      conversation: rawContext.conversation || null,
    };

    const result = await analyzeCommandWithHybridProviders(text, context, {
      allowAi: body?.allowAi !== false,
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    console.error('Assistant API Error:', err);
    const message = err instanceof Error ? err.message : 'Internal Assistant Engine Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
