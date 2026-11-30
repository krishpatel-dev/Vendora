import { GoogleGenerativeAI } from '@google/generative-ai';
import { ParsedCommandBatch, ParsedCommandBatchSchema } from './commandSchema';
import { StoreNluContext, parseTranscriptLocally } from './nluEngine';

export interface NluProviderResult extends ParsedCommandBatch {
  usedGemini: boolean;
}

/**
 * Hybrid NLU Orchestrator:
 * - Always runs deterministic local engine first (Layers 1, 2, 4) for fast, API-free accuracy.
 * - Optionally enhances UNKNOWN or ambiguous phrasing via Gemini (Layer 3) ONLY when GEMINI_API_KEY is configured.
 * - Validates every Gemini response with Zod and falls back gracefully to local output on any error.
 */
export async function analyzeCommandWithHybridProviders(
  transcript: string,
  context: StoreNluContext,
  options?: { allowAi?: boolean }
): Promise<NluProviderResult> {
  const localBatch = parseTranscriptLocally(transcript, context);

  const hasUnknownOrLowConfidence = localBatch.commands.some(
    (cmd) => cmd.action === 'UNKNOWN' || cmd.confidence < 0.55
  );

  const rawApiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const apiKey =
    rawApiKey && !rawApiKey.startsWith('your_') && rawApiKey !== 'placeholder'
      ? rawApiKey
      : '';
  if (!hasUnknownOrLowConfidence || options?.allowAi === false || !apiKey) {
    return {
      ...localBatch,
      usedGemini: false,
      fallback_reason: !apiKey && hasUnknownOrLowConfidence ? 'local_no_api_key' : localBatch.fallback_reason,
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: { responseMimeType: 'application/json' },
    });

    const customerSummary = context.customers
      .slice(0, 30)
      .map((c) => `${c.id}|${c.name}|bal:${c.balance || 0}`)
      .join(', ');
    const productSummary = context.products
      .slice(0, 30)
      .map((p) => `${p.id}|${p.name}|stock:${p.current_stock}|sp:${p.selling_price}`)
      .join(', ');

    const prompt = `You are Vendora's Indian retail NLU parser for kirana stores (Hindi, Gujarati, Hinglish, English).
Convert the spoken command into strict JSON matching ParsedCommandBatch:
{
  "raw_transcript": string,
  "provider": "gemini",
  "commands": [
    {
      "id": string,
      "clause": string,
      "module": "sales" | "customers" | "expenses" | "inventory" | "reports" | "general",
      "action": "CREATE_SALE" | "READ_SALES" | "UPDATE_SALE" | "DELETE_SALE" | "CREATE_CUSTOMER" | "CREATE_CREDIT" | "CREATE_REPAYMENT" | "READ_UDHAAR" | "UPDATE_CUSTOMER" | "UPDATE_TRANSACTION" | "DELETE_CUSTOMER" | "DELETE_TRANSACTION" | "CREATE_EXPENSE" | "READ_EXPENSES" | "UPDATE_EXPENSE" | "DELETE_EXPENSE" | "CREATE_PRODUCT" | "ADD_STOCK" | "REDUCE_STOCK" | "READ_STOCK" | "UPDATE_STOCK" | "UPDATE_PRODUCT" | "ARCHIVE_PRODUCT" | "READ_REPORT" | "SEND_REMINDER" | "CLARIFY" | "UNKNOWN",
      "confidence": number,
      "detected_language": "en" | "hi" | "gu" | "hinglish",
      "entities": { "amount"?: number|null, "customer_id"?: string|null, "customer_name"?: string|null, "product_id"?: string|null, "product_name"?: string|null, "quantity"?: number|null, "unit"?: string|null, "category"?: string|null, "payment_method"?: "cash"|"upi"|"credit"|"mixed"|null, "period"?: "today"|"yesterday"|"last_7d"|"last_30d"|"month"|"all"|null },
      "requires_confirmation": boolean,
      "clarification_required": boolean,
      "missing_information": string[],
      "clarification_options": [],
      "spoken_response": string
    }
  ]
}
Known customers: ${customerSummary || 'None'}
Known products: ${productSummary || 'None'}
User utterance: ${JSON.stringify(transcript)}
Rules: Never invent customers or amounts. Always set requires_confirmation=true for mutations. If ambiguous, set clarification_required=true.`;

    const response = await model.generateContent(prompt);
    const parsedJson = JSON.parse(response.response.text());
    const validated = ParsedCommandBatchSchema.safeParse({
      ...parsedJson,
      raw_transcript: transcript,
      provider: 'gemini',
    });

    if (validated.success) {
      return {
        ...validated.data,
        usedGemini: true,
      };
    }

    return {
      ...localBatch,
      usedGemini: false,
      fallback_reason: 'gemini_schema_mismatch',
    };
  } catch (err: unknown) {
    return {
      ...localBatch,
      usedGemini: false,
      fallback_reason: err instanceof Error ? err.message : 'gemini_error',
    };
  }
}
