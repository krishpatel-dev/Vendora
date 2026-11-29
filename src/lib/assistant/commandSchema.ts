import { z } from 'zod';

export const ModuleNameSchema = z.enum([
  'sales',
  'customers',
  'expenses',
  'inventory',
  'reports',
  'general',
]);
export type ModuleName = z.infer<typeof ModuleNameSchema>;

export const ActionTypeSchema = z.enum([
  // Sales CRUD
  'CREATE_SALE',
  'READ_SALES',
  'UPDATE_SALE',
  'DELETE_SALE',
  // Customers & Udhaar CRUD
  'CREATE_CUSTOMER',
  'CREATE_CREDIT',
  'CREATE_REPAYMENT',
  'READ_UDHAAR',
  'UPDATE_CUSTOMER',
  'UPDATE_TRANSACTION',
  'DELETE_CUSTOMER',
  'DELETE_TRANSACTION',
  // Expenses CRUD
  'CREATE_EXPENSE',
  'READ_EXPENSES',
  'UPDATE_EXPENSE',
  'DELETE_EXPENSE',
  // Inventory & Products CRUD
  'CREATE_PRODUCT',
  'ADD_STOCK',
  'REDUCE_STOCK',
  'READ_STOCK',
  'UPDATE_STOCK',
  'UPDATE_PRODUCT',
  'ARCHIVE_PRODUCT',
  // Reports & Analytics
  'READ_REPORT',
  // Reminders & Notifications
  'SEND_REMINDER',
  // Clarifications & Fallbacks
  'CLARIFY',
  'UNKNOWN',
]);
export type ActionType = z.infer<typeof ActionTypeSchema>;

export const DetectedLanguageSchema = z.enum(['en', 'hi', 'gu', 'hinglish']);
export type DetectedLanguage = z.infer<typeof DetectedLanguageSchema>;

export const PaymentMethodEntitySchema = z.enum([
  'cash',
  'upi',
  'credit',
  'mixed',
  'bank_transfer',
]);
export type PaymentMethodEntity = z.infer<typeof PaymentMethodEntitySchema>;

export const CommandMatchOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  sublabel: z.string().optional(),
  actionOverride: ActionTypeSchema.optional(),
  entitiesPatch: z.record(z.string(), z.unknown()).optional(),
});
export type CommandMatchOption = z.infer<typeof CommandMatchOptionSchema>;

export const ExtractedCommandEntitiesSchema = z.object({
  amount: z.number().nonnegative().nullable().optional(),
  cash_amount: z.number().nonnegative().nullable().optional(),
  credit_amount: z.number().nonnegative().nullable().optional(),
  adjustment_delta: z.number().nullable().optional(),
  customer_id: z.string().nullable().optional(),
  customer_name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  product_id: z.string().nullable().optional(),
  product_name: z.string().nullable().optional(),
  quantity: z.number().nonnegative().nullable().optional(),
  unit: z.string().nullable().optional(),
  price: z.number().nonnegative().nullable().optional(),
  purchase_price: z.number().nonnegative().nullable().optional(),
  low_stock_threshold: z.number().nonnegative().nullable().optional(),
  category: z.string().nullable().optional(),
  payment_method: PaymentMethodEntitySchema.nullable().optional(),
  date: z.string().nullable().optional(),
  period: z
    .enum(['today', 'yesterday', 'last_7d', 'last_30d', 'month', 'year', 'multi_year', 'all'])
    .nullable()
    .optional(),
  duration_number: z.number().nullable().optional(),
  duration_unit: z.enum(['days', 'weeks', 'months', 'years']).nullable().optional(),
  target_record_id: z.string().nullable().optional(),
  target_label: z.string().nullable().optional(),
  target_last: z.boolean().optional(),
  query_focus: z
    .enum([
      'summary',
      'balance',
      'highest_debtor',
      'top_debtors',
      'credit_takers',
      'total_pending',
      'recent_payers',
      'payment_split',
      'cash_drawer',
      'average_bill',
      'highest_sale',
      'comparison',
      'top_selling',
      'low_stock',
      'out_of_stock',
      'dead_stock',
      'valuation',
      'price',
      'top_expense_category',
      'profit',
      'closing',
      'pending_invoices',
    ])
    .nullable()
    .optional(),
  notes: z.string().nullable().optional(),
});
export type ExtractedCommandEntities = z.infer<typeof ExtractedCommandEntitiesSchema>;

export const StructuredCommandSchema = z.object({
  id: z.string(),
  clause: z.string(),
  module: ModuleNameSchema,
  action: ActionTypeSchema,
  confidence: z.number().min(0).max(1),
  detected_language: DetectedLanguageSchema,
  entities: ExtractedCommandEntitiesSchema,
  requires_confirmation: z.boolean(),
  clarification_required: z.boolean(),
  missing_information: z.array(z.string()).default([]),
  clarification_options: z.array(CommandMatchOptionSchema).default([]),
  spoken_response: z.string(),
  preview_summary: z.string().optional(),
});
export type StructuredCommand = z.infer<typeof StructuredCommandSchema>;

export const ParsedCommandBatchSchema = z.object({
  raw_transcript: z.string(),
  provider: z.enum(['local', 'gemini']),
  fallback_reason: z.string().nullable().optional(),
  commands: z.array(StructuredCommandSchema).min(1),
});
export type ParsedCommandBatch = z.infer<typeof ParsedCommandBatchSchema>;

export const MUTATION_ACTIONS = new Set<ActionType>([
  'CREATE_SALE',
  'UPDATE_SALE',
  'DELETE_SALE',
  'CREATE_CUSTOMER',
  'CREATE_CREDIT',
  'CREATE_REPAYMENT',
  'UPDATE_CUSTOMER',
  'UPDATE_TRANSACTION',
  'DELETE_CUSTOMER',
  'DELETE_TRANSACTION',
  'CREATE_EXPENSE',
  'UPDATE_EXPENSE',
  'DELETE_EXPENSE',
  'CREATE_PRODUCT',
  'ADD_STOCK',
  'REDUCE_STOCK',
  'UPDATE_STOCK',
  'UPDATE_PRODUCT',
  'ARCHIVE_PRODUCT',
]);

export function isMutationAction(action: ActionType): boolean {
  return MUTATION_ACTIONS.has(action);
}
