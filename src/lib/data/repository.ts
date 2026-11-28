import {
  Customer,
  Product,
  Sale,
  SaleItem,
  Expense,
  CustomerTransaction,
  InventoryMovement,
  DailyReport,
  Invoice,
  PaymentReminder
} from '@/types/database';
import {
  DEMO_BUSINESS_ID,
  initialDemoCustomers,
  initialDemoProducts,
  initialDemoSales,
  initialDemoExpenses,
  initialDemoCustomerTransactions,
  initialDemoInvoices,
  initialDemoDailyReport
} from './mockData';
import { generate10kRealisticDataset } from './generateMockData';
import { offlineDb } from '@/lib/offline/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

let cached10k: ReturnType<typeof generate10kRealisticDataset> | null = null;
function get10kDataset() {
  if (!cached10k) {
    cached10k = generate10kRealisticDataset();
  }
  return cached10k;
}

const STORAGE_KEYS = {
  CUSTOMERS: 'vendora_customers',
  PRODUCTS: 'vendora_products',
  SALES: 'vendora_sales',
  EXPENSES: 'vendora_expenses',
  TRANSACTIONS: 'vendora_transactions',
  INVOICES: 'vendora_invoices',
  DAILY_REPORTS: 'vendora_daily_reports',
  REMINDERS: 'vendora_reminders',
  SETTINGS: 'vendora_settings'
};

class DataRepository {
  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  private load<T>(key: string, defaultVal: T): T {
    if (!this.isBrowser()) return defaultVal;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultVal;
    } catch (e) {
      console.warn(`Error loading key ${key}`, e);
      return defaultVal;
    }
  }

  private save<T>(key: string, data: T): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Error saving key ${key}`, e);
    }
  }

  private async syncToSupabase(table: string, payload: any): Promise<void> {
    if (!isSupabaseConfigured() || !this.isBrowser()) return;
    try {
      await supabase.from(table).insert(payload);
    } catch (e) {
      console.warn(`Supabase sync error on table ${table}:`, e);
    }
  }

  public resetAllData(): void {
    if (!this.isBrowser()) return;
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
    localStorage.removeItem(STORAGE_KEYS.SALES);
    localStorage.removeItem(STORAGE_KEYS.EXPENSES);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.INVOICES);
    localStorage.removeItem(STORAGE_KEYS.DAILY_REPORTS);
    localStorage.removeItem(STORAGE_KEYS.REMINDERS);
    cached10k = null;
  }

  public getDatasetStats() {
    const ds = get10kDataset();
    return {
      totalRecords: ds.totalRecordsCount,
      salesCount: ds.sales.length,
      expensesCount: ds.expenses.length,
      customersCount: ds.customers.length,
      transactionsCount: ds.transactions.length,
      productsCount: ds.products.length,
      invoicesCount: ds.invoices.length,
      reportsCount: ds.dailyReports.length
    };
  }

  // --- Customers & Balance Calculations ---
  public getCustomers(businessId: string = DEMO_BUSINESS_ID): Customer[] {
    const ds = get10kDataset();
    const userCustomers = this.load<Customer[]>(STORAGE_KEYS.CUSTOMERS, []);
    const baseCustomers = userCustomers.length > 0 ? userCustomers : ds.customers;
    const transactions = this.getCustomerTransactions(undefined, businessId);

    // Dynamic calculation of balances directly from transaction records
    return baseCustomers.map(cust => {
      const custTx = transactions.filter(t => t.customer_id === cust.id);
      const totalCredit = custTx
        .filter(t => t.type === 'credit')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const totalPaid = custTx
        .filter(t => t.type === 'repayment')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const balance = Math.max(0, totalCredit - totalPaid);

      return {
        ...cust,
        total_credit: totalCredit,
        total_paid: totalPaid,
        balance
      };
    });
  }

  public getCustomerById(id: string): Customer | undefined {
    const customers = this.getCustomers();
    return customers.find(c => c.id === id);
  }

  public addCustomer(data: Omit<Customer, 'id' | 'created_at' | 'updated_at'>): Customer {
    const customers = this.getCustomers();
    const newCustomer: Customer = {
      ...data,
      id: `cust-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      total_credit: 0,
      total_paid: 0,
      balance: 0
    };
    const userCustomers = this.load<Customer[]>(STORAGE_KEYS.CUSTOMERS, customers);
    userCustomers.unshift(newCustomer);
    this.save(STORAGE_KEYS.CUSTOMERS, userCustomers);
    this.syncToSupabase('customers', {
      name: newCustomer.name,
      phone: newCustomer.phone,
      address: newCustomer.address,
      notes: newCustomer.notes,
      business_id: newCustomer.business_id
    });
    return newCustomer;
  }

  // --- Customer Transactions (Udhaar Ledger) ---
  public getCustomerTransactions(customerId?: string, businessId: string = DEMO_BUSINESS_ID): CustomerTransaction[] {
    const ds = get10kDataset();
    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const all = [...userTx, ...ds.transactions];
    return customerId ? all.filter(t => t.customer_id === customerId) : all;
  }

  public recordCustomerCredit(
    customerId: string,
    amount: number,
    notes?: string,
    saleId?: string
  ): CustomerTransaction {
    const customer = this.getCustomerById(customerId);
    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const newTx: CustomerTransaction = {
      id: `ctx-${Date.now()}`,
      business_id: customer?.business_id || DEMO_BUSINESS_ID,
      customer_id: customerId,
      customer_name: customer?.name || 'Customer',
      type: 'credit',
      amount,
      notes: notes || 'Credit purchase',
      sale_id: saleId || null,
      created_at: new Date().toISOString()
    };
    userTx.unshift(newTx);
    this.save(STORAGE_KEYS.TRANSACTIONS, userTx);
    this.syncToSupabase('customer_transactions', {
      customer_id: newTx.customer_id,
      business_id: newTx.business_id,
      type: newTx.type,
      amount: newTx.amount,
      notes: newTx.notes,
      sale_id: newTx.sale_id
    });
    return newTx;
  }

  public recordCustomerRepayment(
    customerId: string,
    amount: number,
    paymentMethod: 'cash' | 'upi' = 'cash',
    notes?: string
  ): CustomerTransaction {
    const customer = this.getCustomerById(customerId);
    const userTx = this.load<CustomerTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const newTx: CustomerTransaction = {
      id: `ctx-${Date.now()}`,
      business_id: customer?.business_id || DEMO_BUSINESS_ID,
      customer_id: customerId,
      customer_name: customer?.name || 'Customer',
      type: 'repayment',
      amount,
      payment_method: paymentMethod,
      notes: notes || 'Repayment received',
      sale_id: null,
      created_at: new Date().toISOString()
    };
    userTx.unshift(newTx);
    this.save(STORAGE_KEYS.TRANSACTIONS, userTx);
    this.syncToSupabase('customer_transactions', {
      customer_id: newTx.customer_id,
      business_id: newTx.business_id,
      type: newTx.type,
      amount: newTx.amount,
      payment_method: newTx.payment_method,
      notes: newTx.notes
    });
    return newTx;
  }

  // --- Products & Inventory ---
  public getProducts(businessId: string = DEMO_BUSINESS_ID): Product[] {
    const ds = get10kDataset();
    const userProducts = this.load<Product[]>(STORAGE_KEYS.PRODUCTS, []);
    return userProducts.length > 0 ? userProducts : ds.products;
  }

  public getProductById(id: string): Product | undefined {
    return this.getProducts().find(p => p.id === id);
  }

  public addProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Product {
    const products = this.getProducts();
    const newProduct: Product = {
      ...product,
      id: `prod-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    products.unshift(newProduct);
    this.save(STORAGE_KEYS.PRODUCTS, products);
    return newProduct;
  }

  public updateProduct(id: string, updates: Partial<Product>): Product | undefined {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index === -1) return undefined;
    products[index] = {
      ...products[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.save(STORAGE_KEYS.PRODUCTS, products);
    return products[index];
  }

  public updateStock(productId: string, quantityChange: number, notes?: string): Product | undefined {
    const products = this.getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return undefined;

    const newStock = Math.max(0, product.current_stock + quantityChange);
    return this.updateProduct(productId, { current_stock: newStock });
  }

  // --- Sales Operations ---
  public getSales(businessId: string = DEMO_BUSINESS_ID): Sale[] {
    const ds = get10kDataset();
    const userSales = this.load<Sale[]>(STORAGE_KEYS.SALES, []);
    return [...userSales, ...ds.sales];
  }

  public recordSale(
    saleData: Omit<Sale, 'id' | 'invoice_number' | 'created_at'>,
    items: Array<Omit<SaleItem, 'id' | 'sale_id'>>
  ): Sale {
    const ds = get10kDataset();
    const userSales = this.load<Sale[]>(STORAGE_KEYS.SALES, []);
    const count = userSales.length + ds.sales.length + 1;
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count).padStart(5, '0')}`;
    const saleId = `sale-${Date.now()}`;

    const newSale: Sale = {
      ...saleData,
      id: saleId,
      invoice_number: invoiceNumber,
      created_at: new Date().toISOString(),
      items: items.map((item, idx) => ({
        ...item,
        id: `si-${saleId}-${idx}`,
        sale_id: saleId
      }))
    };

    // Deduct stock for items that match products
    const products = this.getProducts();
    items.forEach(item => {
      const match = products.find(
        p => p.name.toLowerCase() === item.product_name.toLowerCase() ||
             p.id === item.product_id
      );
      if (match) {
        this.updateStock(match.id, -item.quantity, `Sold in ${invoiceNumber}`);
      }
    });

    // If sale payment method is credit and customer specified, record in customer credit ledger
    if (saleData.payment_method === 'credit' && saleData.customer_id) {
      this.recordCustomerCredit(
        saleData.customer_id,
        saleData.total_amount,
        `Credit sale ${invoiceNumber}`,
        saleId
      );
    }

    userSales.unshift(newSale);
    this.save(STORAGE_KEYS.SALES, userSales);
    this.syncToSupabase('sales', {
      business_id: newSale.business_id,
      customer_id: newSale.customer_id,
      invoice_number: newSale.invoice_number,
      total_amount: newSale.total_amount,
      payment_method: newSale.payment_method,
      payment_status: newSale.payment_status,
      notes: newSale.notes
    });

    return newSale;
  }

  // --- Expenses Operations ---
  public getExpenses(businessId: string = DEMO_BUSINESS_ID): Expense[] {
    const ds = get10kDataset();
    const userExpenses = this.load<Expense[]>(STORAGE_KEYS.EXPENSES, []);
    return [...userExpenses, ...ds.expenses];
  }

  public recordExpense(
    expenseData: Omit<Expense, 'id' | 'created_at'>
  ): Expense {
    const userExpenses = this.load<Expense[]>(STORAGE_KEYS.EXPENSES, []);
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    userExpenses.unshift(newExpense);
    this.save(STORAGE_KEYS.EXPENSES, userExpenses);
    this.syncToSupabase('expenses', {
      business_id: newExpense.business_id,
      category: newExpense.category,
      amount: newExpense.amount,
      payment_method: newExpense.payment_method,
      expense_date: newExpense.expense_date,
      notes: newExpense.notes
    });
    return newExpense;
  }

  // --- Invoices (Vendor B2B) ---
  public getInvoices(businessId: string = DEMO_BUSINESS_ID): Invoice[] {
    const ds = get10kDataset();
    const userInvoices = this.load<Invoice[]>(STORAGE_KEYS.INVOICES, []);
    return [...userInvoices, ...ds.invoices];
  }

  public addInvoice(invoice: Omit<Invoice, 'id' | 'created_at'>): Invoice {
    const userInvoices = this.load<Invoice[]>(STORAGE_KEYS.INVOICES, []);
    const newInvoice: Invoice = {
      ...invoice,
      id: `inv-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    userInvoices.unshift(newInvoice);
    this.save(STORAGE_KEYS.INVOICES, userInvoices);
    return newInvoice;
  }

  // --- Daily Reports ---
  public getDailyReports(businessId: string = DEMO_BUSINESS_ID): DailyReport[] {
    const ds = get10kDataset();
    const userReports = this.load<DailyReport[]>(STORAGE_KEYS.DAILY_REPORTS, []);
    return [...userReports, ...ds.dailyReports];
  }

  public saveDailyReport(report: Omit<DailyReport, 'id' | 'created_at'>): DailyReport {
    const userReports = this.load<DailyReport[]>(STORAGE_KEYS.DAILY_REPORTS, []);
    const newReport: DailyReport = {
      ...report,
      id: `rep-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    userReports.unshift(newReport);
    this.save(STORAGE_KEYS.DAILY_REPORTS, userReports);
    return newReport;
  }

  public saveInvoice(invoice: Omit<Invoice, 'id' | 'created_at'>): Invoice {
    return this.addInvoice(invoice);
  }

  public createWhatsAppReminder(customerId: string): { reminder: PaymentReminder; whatsappUrl: string } {
    const customers = this.getCustomers();
    const customer = customers.find(c => c.id === customerId);
    const balance = customer?.balance || 0;
    const phone = customer?.phone ? customer.phone.replace(/[^0-9]/g, '') : '';
    const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;

    const message = `Namaste ${customer?.name || 'Customer'} ji, this is a friendly reminder from Shree Ganesh General Store that your pending udhaar balance is ₹${balance.toLocaleString('en-IN')}. Please pay at your earliest convenience via UPI or cash. Dhanyawad!`;

    const encoded = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;

    const reminder: PaymentReminder = {
      id: `rem-${Date.now()}`,
      business_id: DEMO_BUSINESS_ID,
      customer_id: customerId,
      customer_name: customer?.name,
      customer_phone: customer?.phone,
      amount_due: balance,
      message_text: message,
      channel: 'whatsapp',
      sent_status: 'opened_link',
      created_at: new Date().toISOString()
    };

    const userReminders = this.load<PaymentReminder[]>(STORAGE_KEYS.REMINDERS, []);
    userReminders.unshift(reminder);
    this.save(STORAGE_KEYS.REMINDERS, userReminders);

    return { reminder, whatsappUrl };
  }

  public generateDailyReport(dateStr: string): DailyReport {
    const sales = this.getSales().filter(s => s.created_at.startsWith(dateStr));
    const expenses = this.getExpenses().filter(e => e.expense_date === dateStr);
    const transactions = this.getCustomerTransactions().filter(t => t.created_at.startsWith(dateStr));
    const products = this.getProducts();

    const totalSales = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const cashSales = sales.filter(s => s.payment_method === 'cash').reduce((sum, s) => sum + Number(s.total_amount), 0);
    const upiSales = sales.filter(s => s.payment_method === 'upi').reduce((sum, s) => sum + Number(s.total_amount), 0);
    const creditSales = sales.filter(s => s.payment_method === 'credit').reduce((sum, s) => sum + Number(s.total_amount), 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const totalCreditCollected = transactions
      .filter(t => t.type === 'repayment')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const totalCreditGiven = transactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const stockValuation = products.reduce((sum, p) => sum + (p.current_stock * p.purchase_price), 0);
    const grossProfitEstimate = Math.round(totalSales * 0.22);

    const report: DailyReport = {
      id: `rep-${dateStr}`,
      business_id: DEMO_BUSINESS_ID,
      report_date: dateStr,
      total_sales: totalSales,
      total_expenses: totalExpenses,
      total_credit_given: totalCreditGiven,
      total_credit_collected: totalCreditCollected,
      gross_profit_estimate: grossProfitEstimate,
      cash_sales: cashSales,
      upi_sales: upiSales,
      credit_sales: creditSales,
      stock_valuation: stockValuation,
      notes: `Automated closing report generated for ${dateStr}`,
      created_at: new Date().toISOString()
    };

    return report;
  }
}

export const repository = new DataRepository();
