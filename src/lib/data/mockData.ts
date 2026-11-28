import {
  Customer,
  Product,
  Sale,
  Expense,
  CustomerTransaction,
  DailyReport,
  Business,
  Profile,
  Invoice
} from '@/types/database';

export const DEMO_BUSINESS_ID = 'demo-business-001';
export const DEMO_USER_ID = 'demo-user-001';

export const initialDemoProfile: Profile = {
  id: DEMO_USER_ID,
  full_name: 'Rajesh Kumar',
  phone: '+91 98765 43210',
  preferred_language: 'en',
  created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  updated_at: new Date().toISOString()
};

export const initialDemoBusiness: Business = {
  id: DEMO_BUSINESS_ID,
  owner_id: DEMO_USER_ID,
  name: 'Shree Ganesh General Store & Kirana',
  category: 'Kirana & Grocery',
  currency: 'INR',
  address: 'Shop 12, Main Bazaar, Sector 4, Gandhinagar',
  phone: '+91 98765 43210',
  created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  updated_at: new Date().toISOString()
};

export const initialDemoCustomers: Customer[] = [
  {
    id: 'cust-1',
    business_id: DEMO_BUSINESS_ID,
    name: 'Ramesh Patel',
    phone: '+91 98250 12345',
    address: 'B-14, Shanti Nagar Society',
    notes: 'Regular customer, pays on 1st of month',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    total_credit: 2500,
    total_paid: 2000,
    balance: 500
  },
  {
    id: 'cust-2',
    business_id: DEMO_BUSINESS_ID,
    name: 'Suresh Sharma',
    phone: '+91 94260 98765',
    address: 'Plot 42, Gayatri Colony',
    notes: 'Buys monthly groceries on udhaar',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    total_credit: 3200,
    total_paid: 2400,
    balance: 800
  },
  {
    id: 'cust-3',
    business_id: DEMO_BUSINESS_ID,
    name: 'Priya Mehta',
    phone: '+91 98980 54321',
    address: 'Flat 302, Gokul Apts',
    notes: 'Usually pays via GPay UPI',
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    total_credit: 850,
    total_paid: 500,
    balance: 350
  },
  {
    id: 'cust-4',
    business_id: DEMO_BUSINESS_ID,
    name: 'Dinesh Bhai (Sharmaji)',
    phone: '+91 97240 11223',
    address: 'C-7, Old Market Road',
    notes: 'Tea stall vendor, weekly settlement',
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    total_credit: 4200,
    total_paid: 2700,
    balance: 1500
  },
  {
    id: 'cust-5',
    business_id: DEMO_BUSINESS_ID,
    name: 'Anita Verma',
    phone: '+91 99090 88776',
    address: 'A-101, Nilkanth Residency',
    notes: 'Cleared all previous dues',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    total_credit: 1200,
    total_paid: 1200,
    balance: 0
  }
];

export const initialDemoProducts: Product[] = [
  {
    id: 'prod-1',
    business_id: DEMO_BUSINESS_ID,
    name: 'Aashirvaad Sharbati Atta 5kg',
    sku: 'ATT-AAS-5K',
    category: 'Grains & Flours',
    unit: 'packet',
    purchase_price: 260,
    selling_price: 310,
    current_stock: 18,
    low_stock_threshold: 5,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-2',
    business_id: DEMO_BUSINESS_ID,
    name: 'Fortune Sunlite Refined Oil 1L',
    sku: 'OIL-FOR-1L',
    category: 'Oils & Ghee',
    unit: 'packet',
    purchase_price: 125,
    selling_price: 145,
    current_stock: 24,
    low_stock_threshold: 8,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-3',
    business_id: DEMO_BUSINESS_ID,
    name: 'Madhur Pure & Hygienic Sugar 1kg',
    sku: 'SUG-MAD-1K',
    category: 'Sugar & Salt',
    unit: 'kg',
    purchase_price: 40,
    selling_price: 48,
    current_stock: 45,
    low_stock_threshold: 15,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-4',
    business_id: DEMO_BUSINESS_ID,
    name: 'Tata Salt Vacuum Evaporated 1kg',
    sku: 'SLT-TAT-1K',
    category: 'Sugar & Salt',
    unit: 'packet',
    purchase_price: 22,
    selling_price: 28,
    current_stock: 35,
    low_stock_threshold: 10,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-5',
    business_id: DEMO_BUSINESS_ID,
    name: 'Maggi 2-Minute Masala Noodles 4-Pack',
    sku: 'MAG-2M-4P',
    category: 'Snacks & Packaged Food',
    unit: 'packet',
    purchase_price: 52,
    selling_price: 60,
    current_stock: 4, // Low stock trigger
    low_stock_threshold: 10,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-6',
    business_id: DEMO_BUSINESS_ID,
    name: 'Amul Taaza Homogenised Milk 500ml',
    sku: 'MLK-AMU-500',
    category: 'Dairy',
    unit: 'packet',
    purchase_price: 26,
    selling_price: 29,
    current_stock: 6, // Low stock trigger
    low_stock_threshold: 12,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-7',
    business_id: DEMO_BUSINESS_ID,
    name: 'Wagh Bakri Premium CTC Tea 500g',
    sku: 'TEA-WAG-500',
    category: 'Beverages',
    unit: 'packet',
    purchase_price: 230,
    selling_price: 275,
    current_stock: 14,
    low_stock_threshold: 5,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-8',
    business_id: DEMO_BUSINESS_ID,
    name: 'India Gate Dubar Basmati Rice 5kg',
    sku: 'RCE-IND-5K',
    category: 'Grains & Flours',
    unit: 'packet',
    purchase_price: 480,
    selling_price: 560,
    current_stock: 9,
    low_stock_threshold: 4,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prod-9',
    business_id: DEMO_BUSINESS_ID,
    name: 'Parle-G Gold Biscuits 1kg Pack',
    sku: 'BIS-PRL-1K',
    category: 'Snacks & Packaged Food',
    unit: 'packet',
    purchase_price: 75,
    selling_price: 90,
    current_stock: 2, // Low stock trigger
    low_stock_threshold: 8,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  }
];

export const initialDemoCustomerTransactions: CustomerTransaction[] = [
  {
    id: 'ctx-1',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-1',
    customer_name: 'Ramesh Patel',
    type: 'credit',
    amount: 1500,
    notes: 'Monthly kirana goods',
    created_at: new Date(Date.now() - 10 * 86400000).toISOString()
  },
  {
    id: 'ctx-2',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-1',
    customer_name: 'Ramesh Patel',
    type: 'repayment',
    amount: 1000,
    payment_method: 'cash',
    notes: 'Cash payment received',
    created_at: new Date(Date.now() - 6 * 86400000).toISOString()
  },
  {
    id: 'ctx-3',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-1',
    customer_name: 'Ramesh Patel',
    type: 'credit',
    amount: 1000,
    notes: 'Atta and refined oil on credit',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString()
  },
  {
    id: 'ctx-4',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-1',
    customer_name: 'Ramesh Patel',
    type: 'repayment',
    amount: 1000,
    payment_method: 'upi',
    notes: 'GPay payment',
    created_at: new Date(Date.now() - 1 * 86400000).toISOString()
  },
  {
    id: 'ctx-5',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-2',
    customer_name: 'Suresh Sharma',
    type: 'credit',
    amount: 3200,
    notes: 'Kirana ration for wedding prep',
    created_at: new Date(Date.now() - 7 * 86400000).toISOString()
  },
  {
    id: 'ctx-6',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-2',
    customer_name: 'Suresh Sharma',
    type: 'repayment',
    amount: 2400,
    payment_method: 'cash',
    notes: 'Partial cash payment',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString()
  },
  {
    id: 'ctx-7',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-4',
    customer_name: 'Dinesh Bhai (Sharmaji)',
    type: 'credit',
    amount: 4200,
    notes: 'Tea, sugar and milk supplies',
    created_at: new Date(Date.now() - 4 * 86400000).toISOString()
  },
  {
    id: 'ctx-8',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-4',
    customer_name: 'Dinesh Bhai (Sharmaji)',
    type: 'repayment',
    amount: 2700,
    payment_method: 'cash',
    notes: 'Weekly collection',
    created_at: new Date(Date.now() - 1 * 86400000).toISOString()
  }
];

export const initialDemoSales: Sale[] = [
  {
    id: 'sale-1',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-1',
    customer_name: 'Ramesh Patel',
    invoice_number: 'INV-2026-001',
    total_amount: 920,
    payment_method: 'cash',
    payment_status: 'paid',
    notes: 'Atta, Sugar and Tea',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    items: [
      { id: 'si-1', sale_id: 'sale-1', product_name: 'Aashirvaad Sharbati Atta 5kg', quantity: 2, unit_price: 310, total_price: 620 },
      { id: 'si-2', sale_id: 'sale-1', product_name: 'Madhur Pure & Hygienic Sugar 1kg', quantity: 2, unit_price: 48, total_price: 96 },
      { id: 'si-3', sale_id: 'sale-1', product_name: 'Wagh Bakri Premium CTC Tea 500g', quantity: 1, unit_price: 275, total_price: 275 }
    ]
  },
  {
    id: 'sale-2',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-3',
    customer_name: 'Priya Mehta',
    invoice_number: 'INV-2026-002',
    total_amount: 1450,
    payment_method: 'upi',
    payment_status: 'paid',
    notes: 'GPay payment received',
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    items: [
      { id: 'si-4', sale_id: 'sale-2', product_name: 'Fortune Sunlite Refined Oil 1L', quantity: 5, unit_price: 145, total_price: 725 },
      { id: 'si-5', sale_id: 'sale-2', product_name: 'India Gate Dubar Basmati Rice 5kg', quantity: 1, unit_price: 560, total_price: 560 },
      { id: 'si-6', sale_id: 'sale-2', product_name: 'Maggi 2-Minute Masala Noodles 4-Pack', quantity: 2, unit_price: 60, total_price: 120 }
    ]
  },
  {
    id: 'sale-3',
    business_id: DEMO_BUSINESS_ID,
    customer_id: null,
    customer_name: 'Counter Customer (Walk-in)',
    invoice_number: 'INV-2026-003',
    total_amount: 580,
    payment_method: 'cash',
    payment_status: 'paid',
    notes: 'Quick counter sale',
    created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    items: [
      { id: 'si-7', sale_id: 'sale-3', product_name: 'Tata Salt Vacuum Evaporated 1kg', quantity: 2, unit_price: 28, total_price: 56 },
      { id: 'si-8', sale_id: 'sale-3', product_name: 'Amul Taaza Homogenised Milk 500ml', quantity: 4, unit_price: 29, total_price: 116 },
      { id: 'si-9', sale_id: 'sale-3', product_name: 'Parle-G Gold Biscuits 1kg Pack', quantity: 2, unit_price: 90, total_price: 180 }
    ]
  },
  {
    id: 'sale-4',
    business_id: DEMO_BUSINESS_ID,
    customer_id: 'cust-4',
    customer_name: 'Dinesh Bhai (Sharmaji)',
    invoice_number: 'INV-2026-004',
    total_amount: 2500,
    payment_method: 'credit',
    payment_status: 'pending',
    notes: 'Udhaar on shop account',
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    items: [
      { id: 'si-10', sale_id: 'sale-4', product_name: 'Madhur Pure & Hygienic Sugar 1kg', quantity: 15, unit_price: 48, total_price: 720 },
      { id: 'si-11', sale_id: 'sale-4', product_name: 'Wagh Bakri Premium CTC Tea 500g', quantity: 4, unit_price: 275, total_price: 1100 },
      { id: 'si-12', sale_id: 'sale-4', product_name: 'Amul Taaza Homogenised Milk 500ml', quantity: 20, unit_price: 29, total_price: 580 }
    ]
  }
];

export const initialDemoExpenses: Expense[] = [
  {
    id: 'exp-1',
    business_id: DEMO_BUSINESS_ID,
    category: 'Electricity & Utilities',
    amount: 850,
    payment_method: 'upi',
    description: 'Shop electricity bill payment for November',
    expense_date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0],
    created_at: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    id: 'exp-2',
    business_id: DEMO_BUSINESS_ID,
    category: 'Transport & Logistics',
    amount: 450,
    payment_method: 'cash',
    description: 'Auto freight charges for wholesaler delivery from APMC market',
    expense_date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    created_at: new Date(Date.now() - 2 * 86400000).toISOString()
  },
  {
    id: 'exp-3',
    business_id: DEMO_BUSINESS_ID,
    category: 'Staff & Salary',
    amount: 1500,
    payment_method: 'cash',
    description: 'Advance to shop helper Pappu',
    expense_date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0],
    created_at: new Date(Date.now() - 1 * 86400000).toISOString()
  },
  {
    id: 'exp-4',
    business_id: DEMO_BUSINESS_ID,
    category: 'Shop Maintenance',
    amount: 320,
    payment_method: 'cash',
    description: 'Cleaning materials and LED tube replacement',
    expense_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString()
  }
];

export const initialDemoInvoices: Invoice[] = [
  {
    id: 'inv-doc-1',
    business_id: DEMO_BUSINESS_ID,
    invoice_type: 'vendor_bill',
    vendor_or_customer_name: 'Mahavir Wholesalers & Distributors',
    invoice_number: 'MWD-9842',
    total_amount: 8400,
    tax_amount: 420,
    invoice_date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0],
    status: 'verified',
    items: [
      { id: 'ii-1', invoice_id: 'inv-doc-1', description: 'Fortune Refined Oil 1L (Carton 24 pcs)', quantity: 24, unit_price: 125, total_amount: 3000 },
      { id: 'ii-2', invoice_id: 'inv-doc-1', description: 'Aashirvaad Atta 5kg (15 bags)', quantity: 15, unit_price: 260, total_amount: 3900 },
      { id: 'ii-3', invoice_id: 'inv-doc-1', description: 'Madhur Sugar 50kg bag', quantity: 1, unit_price: 1500, total_amount: 1500 }
    ],
    created_at: new Date(Date.now() - 3 * 86400000).toISOString()
  }
];

export const initialDemoDailyReport: DailyReport = {
  id: 'dr-today',
  business_id: DEMO_BUSINESS_ID,
  report_date: new Date().toISOString().split('T')[0],
  total_sales: 3080,
  total_expenses: 320,
  total_credit_given: 2500,
  total_credit_collected: 1000,
  gross_profit_estimate: 620,
  cash_sales: 580,
  upi_sales: 0,
  credit_sales: 2500,
  stock_valuation: 38450,
  notes: 'High credit purchase today by tea stall. Low stock alert for Maggi and Amul Milk.',
  created_at: new Date().toISOString()
};
