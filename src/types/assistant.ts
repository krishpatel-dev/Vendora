export type IntentType =
  | 'ADD_SALE'
  | 'ADD_EXPENSE'
  | 'ADD_CUSTOMER'
  | 'ADD_CREDIT'
  | 'RECORD_REPAYMENT'
  | 'ADD_PRODUCT'
  | 'UPDATE_INVENTORY'
  | 'CHECK_STOCK'
  | 'CHECK_SALES'
  | 'CHECK_EXPENSES'
  | 'CHECK_UDHAAR'
  | 'GENERATE_REPORT'
  | 'GET_BUSINESS_INSIGHT'
  | 'SEND_PAYMENT_REMINDER'
  | 'UNKNOWN';

export interface ExtractedEntities {
  customer_name?: string;
  customer_phone?: string;
  product_name?: string;
  category?: string;
  amount?: number;
  quantity?: number;
  unit?: string;
  payment_method?: 'cash' | 'upi' | 'credit';
  transaction_type?: 'sale' | 'expense' | 'credit' | 'repayment';
  date?: string;
  notes?: string;
  items?: Array<{
    product_name: string;
    quantity: number;
    unit_price?: number;
    total_price?: number;
    unit?: string;
  }>;
}

export interface IntentAnalysisResult {
  intent: IntentType;
  confidence: number;
  language: 'en' | 'hi' | 'gu' | 'hinglish';
  entities: ExtractedEntities;
  requires_confirmation: boolean;
  confirmation_prompt: {
    en: string;
    hi: string;
    gu: string;
  };
  missing_information?: string[];
  spoken_response: {
    en: string;
    hi: string;
    gu: string;
  };
}

export interface AssistantMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  audio_url?: string;
  intent?: IntentType;
  entities?: ExtractedEntities;
  status: 'pending_confirmation' | 'confirmed' | 'rejected' | 'completed';
  created_at: string;
}

export type VoiceActivityStatus = 'completed' | 'awaiting_confirmation' | 'cancelled' | 'error' | 'clarification';

export type {
  ModuleName,
  ActionType,
  DetectedLanguage,
  PaymentMethodEntity,
  CommandMatchOption,
  ExtractedCommandEntities,
  StructuredCommand,
  ParsedCommandBatch,
} from '@/lib/assistant/commandSchema';

export interface VoiceActivityItem {
  id: string;
  command: string;
  intent: IntentType;
  summary: string;
  status: VoiceActivityStatus;
  timestamp: string;
  page?: string;
}
