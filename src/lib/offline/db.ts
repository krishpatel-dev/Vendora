import Dexie, { Table } from 'dexie';
import {
  Customer,
  Product,
  Sale,
  SaleItem,
  Expense,
  CustomerTransaction,
  InventoryMovement,
  DailyReport,
  PendingOperation,
  BusinessMemory,
  PaymentReminder,
  Invoice
} from '@/types/database';

export class VendoraOfflineDatabase extends Dexie {
  customers!: Table<Customer, string>;
  products!: Table<Product, string>;
  sales!: Table<Sale, string>;
  sale_items!: Table<SaleItem, string>;
  expenses!: Table<Expense, string>;
  customer_transactions!: Table<CustomerTransaction, string>;
  inventory_movements!: Table<InventoryMovement, string>;
  daily_reports!: Table<DailyReport, string>;
  pending_operations!: Table<PendingOperation, string>;
  business_memory!: Table<BusinessMemory, string>;
  payment_reminders!: Table<PaymentReminder, string>;
  invoices!: Table<Invoice, string>;

  constructor() {
    super('VendoraLocalDB');
    this.version(1).stores({
      customers: 'id, business_id, name, phone, created_at',
      products: 'id, business_id, name, category, sku, current_stock',
      sales: 'id, business_id, customer_id, invoice_number, payment_method, created_at',
      sale_items: 'id, sale_id, product_id, product_name',
      expenses: 'id, business_id, category, expense_date, created_at',
      customer_transactions: 'id, business_id, customer_id, type, created_at',
      inventory_movements: 'id, business_id, product_id, movement_type, created_at',
      daily_reports: 'id, [business_id+report_date], report_date',
      pending_operations: 'id, idempotency_key, business_id, operation_type, status, created_at',
      business_memory: 'id, [business_id+key], category, last_updated',
      payment_reminders: 'id, business_id, customer_id, created_at',
      invoices: 'id, business_id, invoice_number, status, invoice_date'
    });
  }
}

export const offlineDb = typeof window !== 'undefined' ? new VendoraOfflineDatabase() : ({} as VendoraOfflineDatabase);
