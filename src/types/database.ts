export type Language = 'en' | 'hi' | 'gu';

export type PaymentMethod = 'cash' | 'upi' | 'credit' | 'mixed' | 'bank_transfer';
export type PaymentStatus = 'paid' | 'partial' | 'pending';

export interface Profile {
  id: string;
  full_name: string;
  phone?: string;
  preferred_language: Language;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  category: string;
  currency: string;
  address?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  business_id: string;
  name: string;
  phone?: string;
  address?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  archived?: boolean;
  // Computed / aggregated
  total_credit?: number;
  total_paid?: number;
  balance?: number;
}

export type UnitType = 'packet' | 'kg' | 'gm' | 'litre' | 'piece' | 'box' | 'bottle' | 'tin' | 'jar' | 'pack' | 'tube';

export interface Product {
  id: string;
  business_id: string;
  name: string;
  sku?: string;
  category: string;
  unit: UnitType;
  purchase_price: number;
  selling_price: number;
  current_stock: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
  archived?: boolean;
}

export interface Sale {
  id: string;
  business_id: string;
  customer_id?: string | null;
  customer_name?: string;
  invoice_number: string;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  cash_amount?: number;
  credit_amount?: number;
  notes?: string;
  created_at: string;
  archived?: boolean;
  items?: SaleItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id?: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at?: string;
}

export interface Expense {
  id: string;
  business_id: string;
  category: string;
  amount: number;
  payment_method: PaymentMethod;
  description?: string;
  receipt_url?: string;
  expense_date: string;
  notes?: string;
  created_at: string;
  archived?: boolean;
}

export type CustomerTransactionType = 'credit' | 'repayment' | 'adjustment';

export interface CustomerTransaction {
  id: string;
  business_id: string;
  customer_id: string;
  customer_name?: string;
  type: CustomerTransactionType;
  amount: number;
  sale_id?: string | null;
  payment_method?: string | null;
  notes?: string;
  created_at: string;
  archived?: boolean;
  reversed_transaction_id?: string;
}

export interface InventoryMovement {
  id: string;
  business_id: string;
  product_id: string;
  product_name?: string;
  movement_type: 'sale' | 'purchase' | 'adjustment' | 'return';
  quantity_change: number;
  notes?: string;
  reference_id?: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  business_id: string;
  invoice_type: 'sale' | 'vendor_bill';
  vendor_or_customer_name: string;
  invoice_number: string;
  total_amount: number;
  tax_amount: number;
  invoice_date: string;
  image_url?: string;
  status: 'draft' | 'verified' | 'saved';
  confidence_score?: number;
  raw_ocr_data?: Record<string, unknown>;
  created_at: string;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
}

export interface PaymentReminder {
  id: string;
  business_id: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  amount_due: number;
  message_text: string;
  channel: 'whatsapp';
  sent_status: 'opened_link' | 'sent' | 'failed';
  created_at: string;
}

export interface DailyReport {
  id: string;
  business_id: string;
  report_date: string;
  total_sales: number;
  total_expenses: number;
  total_credit_given: number;
  total_credit_collected: number;
  gross_profit_estimate: number;
  cash_sales: number;
  upi_sales: number;
  credit_sales: number;
  stock_valuation: number;
  notes?: string;
  created_at: string;
  archived?: boolean;
  reversed_transaction_id?: string;
}

export interface BusinessMemory {
  id: string;
  business_id: string;
  key: string;
  value: Record<string, unknown> | string;
  category: 'customer_alias' | 'product_alias' | 'preference' | 'habit' | 'general';
  confidence: number;
  last_updated: string;
}

export interface PendingOperation {
  id: string;
  business_id: string;
  idempotency_key: string;
  operation_type: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'synced' | 'failed';
  error_message?: string;
  created_at: string;
  synced_at?: string;
}
