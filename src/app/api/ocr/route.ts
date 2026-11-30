import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('image') as File | null;
    const sampleType = formData.get('sampleType') as string | null;

    // Check if sample demo invoice is requested
    if (sampleType === 'mahavir_wholesaler' || !file) {
      return NextResponse.json({
        vendor_name: 'Mahavir Wholesalers & Distributors',
        invoice_number: 'MWD-9842',
        invoice_date: new Date().toISOString().split('T')[0],
        total_amount: 8400,
        tax_amount: 420,
        items: [
          {
            description: 'Fortune Sunlite Refined Oil 1L (Carton 24 pcs)',
            quantity: 24,
            unit_price: 125,
            total_amount: 3000
          },
          {
            description: 'Aashirvaad Sharbati Atta 5kg (15 bags)',
            quantity: 15,
            unit_price: 260,
            total_amount: 3900
          },
          {
            description: 'Madhur Pure Sugar 50kg wholesale bag',
            quantity: 1,
            unit_price: 1500,
            total_amount: 1500
          }
        ]
      });
    }

    const rawApiKey = process.env.GEMINI_API_KEY?.trim() || '';
    const apiKey =
      rawApiKey && !rawApiKey.startsWith('your_') && rawApiKey !== 'placeholder'
        ? rawApiKey
        : '';

    if (apiKey) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        const bytes = await file.arrayBuffer();
        const base64Data = Buffer.from(bytes).toString('base64');

        const prompt = `
You are an expert OCR and financial document analysis assistant for Indian retail and wholesale invoices.
Analyze this invoice image and extract the structured information in pure JSON without markdown backticks:
{
  "vendor_name": string,
  "invoice_number": string,
  "invoice_date": "YYYY-MM-DD",
  "total_amount": number,
  "tax_amount": number,
  "items": [
    {
      "description": string,
      "quantity": number,
      "unit_price": number,
      "total_amount": number
    }
  ]
}
`;

        const result = await model.generateContent([
          prompt,
          {
            inlineData: {
              data: base64Data,
              mimeType: file.type || 'image/jpeg'
            }
          }
        ]);

        const text = result.response.text();
        const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return NextResponse.json({ ...parsed, ocrMode: 'gemini' });
      } catch (geminiErr) {
        console.warn('Gemini OCR error, falling back to mock extraction:', geminiErr);
      }
    }

    // Default intelligent fallback when key is not set or Gemini fails
    return NextResponse.json({
      ocrMode: apiKey ? 'demo_fallback' : 'demo_key_not_set',
      notice: apiKey
        ? 'Gemini OCR unavailable — loaded sample bill extraction for review.'
        : 'GEMINI_API_KEY not set — loaded sample bill extraction for review.',
      vendor_name: 'Gujarat Agro Wholesalers & Co.',
      invoice_number: `INV-${Date.now().toString().slice(-4)}`,
      invoice_date: new Date().toISOString().split('T')[0],
      total_amount: 4500,
      tax_amount: 225,
      items: [
        {
          description: 'Tata Salt Vacuum Evaporated 1kg (Bundle 50 pcs)',
          quantity: 50,
          unit_price: 22,
          total_amount: 1100
        },
        {
          description: 'Maggi 2-Minute Masala Noodles (Master Carton)',
          quantity: 40,
          unit_price: 52,
          total_amount: 2080
        },
        {
          description: 'Wagh Bakri CTC Tea 500g (6 pkts)',
          quantity: 6,
          unit_price: 220,
          total_amount: 1320
        }
      ]
    });
  } catch (err: unknown) {
    console.error('OCR Route error:', err);
    const message = err instanceof Error ? err.message : 'Failed to process invoice OCR';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
