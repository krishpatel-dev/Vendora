-- Supabase SQL Schema for Vendora - AI-Powered Voice-First Business Assistant
-- Enables Row Level Security (RLS) for all tables with multi-tenant isolation by business_id

-- 1. Profiles Table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    preferred_language TEXT DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'gu')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Businesses Table
CREATE TABLE IF NOT EXISTS public.businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'Kirana & Grocery',
    currency TEXT DEFAULT 'INR',
    address TEXT,
    phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Customers Table
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    sku TEXT,
    category TEXT DEFAULT 'General',
    unit TEXT DEFAULT 'packet', -- packet, kg, gm, litre, piece, box, bottle
    purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    current_stock NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    low_stock_threshold NUMERIC(12, 2) DEFAULT 5.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    invoice_number TEXT NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'upi', 'credit', 'mixed')),
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'partial', 'pending')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Sale Items Table
CREATE TABLE IF NOT EXISTS public.sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    quantity NUMERIC(12, 2) NOT NULL DEFAULT 1.00,
    unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Expenses Table
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'Other', -- Rent, Utilities, Transport, Stock, Salary, Maintenance
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'credit')),
    description TEXT,
    receipt_url TEXT,
    expense_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Customer Transactions Table (Udhaar / Credit Ledger)
CREATE TABLE IF NOT EXISTS public.customer_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('credit', 'repayment', 'adjustment')),
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
    payment_method TEXT, -- for repayment: cash, upi
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Inventory Movements Table
CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('sale', 'purchase', 'adjustment', 'return')),
    quantity_change NUMERIC(12, 2) NOT NULL,
    notes TEXT,
    reference_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Invoices Table (OCR & Uploads)
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    invoice_type TEXT DEFAULT 'vendor_bill' CHECK (invoice_type IN ('sale', 'vendor_bill')),
    vendor_or_customer_name TEXT,
    invoice_number TEXT,
    total_amount NUMERIC(12, 2) DEFAULT 0.00,
    tax_amount NUMERIC(12, 2) DEFAULT 0.00,
    invoice_date DATE DEFAULT CURRENT_DATE,
    image_url TEXT,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'verified', 'saved')),
    raw_ocr_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Invoice Items Table
CREATE TABLE IF NOT EXISTS public.invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity NUMERIC(12, 2) DEFAULT 1.00,
    unit_price NUMERIC(12, 2) DEFAULT 0.00,
    total_amount NUMERIC(12, 2) DEFAULT 0.00
);

-- 12. Payment Reminders Table
CREATE TABLE IF NOT EXISTS public.payment_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    amount_due NUMERIC(12, 2) NOT NULL,
    message_text TEXT NOT NULL,
    channel TEXT DEFAULT 'whatsapp',
    sent_status TEXT DEFAULT 'opened_link' CHECK (sent_status IN ('opened_link', 'sent', 'failed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Daily Reports Table
CREATE TABLE IF NOT EXISTS public.daily_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    report_date DATE NOT NULL,
    total_sales NUMERIC(12, 2) DEFAULT 0.00,
    total_expenses NUMERIC(12, 2) DEFAULT 0.00,
    total_credit_given NUMERIC(12, 2) DEFAULT 0.00,
    total_credit_collected NUMERIC(12, 2) DEFAULT 0.00,
    gross_profit_estimate NUMERIC(12, 2) DEFAULT 0.00,
    cash_sales NUMERIC(12, 2) DEFAULT 0.00,
    upi_sales NUMERIC(12, 2) DEFAULT 0.00,
    credit_sales NUMERIC(12, 2) DEFAULT 0.00,
    stock_valuation NUMERIC(12, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (business_id, report_date)
);

-- 14. Assistant Conversations Table
CREATE TABLE IF NOT EXISTS public.assistant_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    language TEXT DEFAULT 'en',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Assistant Messages Table
CREATE TABLE IF NOT EXISTS public.assistant_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.assistant_conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    audio_url TEXT,
    intent TEXT,
    entities JSONB,
    status TEXT DEFAULT 'completed' CHECK (status IN ('pending_confirmation', 'confirmed', 'rejected', 'completed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Business Memory Table
CREATE TABLE IF NOT EXISTS public.business_memory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value JSONB NOT NULL,
    category TEXT DEFAULT 'general' CHECK (category IN ('customer_alias', 'product_alias', 'preference', 'habit', 'general')),
    confidence NUMERIC(3, 2) DEFAULT 1.00,
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (business_id, key)
);

-- 17. Pending Offline Operations Table
CREATE TABLE IF NOT EXISTS public.pending_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    idempotency_key TEXT UNIQUE NOT NULL,
    operation_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'synced', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    synced_at TIMESTAMPTZ
);

-- Create Indexes for High Performance
CREATE INDEX IF NOT EXISTS idx_customers_business ON public.customers(business_id);
CREATE INDEX IF NOT EXISTS idx_products_business ON public.products(business_id);
CREATE INDEX IF NOT EXISTS idx_sales_business ON public.sales(business_id);
CREATE INDEX IF NOT EXISTS idx_sales_created ON public.sales(created_at);
CREATE INDEX IF NOT EXISTS idx_expenses_business ON public.expenses(business_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_customer_tx_customer ON public.customer_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON public.inventory_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_assistant_msg_conv ON public.assistant_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_pending_ops ON public.pending_operations(business_id, status);

-- ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assistant_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assistant_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_operations ENABLE ROW LEVEL SECURITY;

-- Helper function to check business ownership
CREATE OR REPLACE FUNCTION public.check_user_owns_business(b_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.businesses
        WHERE id = b_id AND owner_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Businesses Policies
CREATE POLICY "Users can view own businesses" ON public.businesses
    FOR SELECT USING (owner_id = auth.uid());
CREATE POLICY "Users can create own business" ON public.businesses
    FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Users can update own business" ON public.businesses
    FOR UPDATE USING (owner_id = auth.uid());

-- Customers Policies
CREATE POLICY "Users can manage customers in their business" ON public.customers
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Products Policies
CREATE POLICY "Users can manage products in their business" ON public.products
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Sales Policies
CREATE POLICY "Users can manage sales in their business" ON public.sales
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Sale Items Policies
CREATE POLICY "Users can manage sale items in their business" ON public.sale_items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.sales s
            WHERE s.id = sale_items.sale_id AND check_user_owns_business(s.business_id)
        )
    );

-- Expenses Policies
CREATE POLICY "Users can manage expenses in their business" ON public.expenses
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Customer Transactions Policies
CREATE POLICY "Users can manage customer transactions in their business" ON public.customer_transactions
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Inventory Movements Policies
CREATE POLICY "Users can manage inventory movements in their business" ON public.inventory_movements
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Invoices Policies
CREATE POLICY "Users can manage invoices in their business" ON public.invoices
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Invoice Items Policies
CREATE POLICY "Users can manage invoice items in their business" ON public.invoice_items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.invoices i
            WHERE i.id = invoice_items.invoice_id AND check_user_owns_business(i.business_id)
        )
    );

-- Payment Reminders Policies
CREATE POLICY "Users can manage payment reminders in their business" ON public.payment_reminders
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Daily Reports Policies
CREATE POLICY "Users can manage daily reports in their business" ON public.daily_reports
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Assistant Conversations Policies
CREATE POLICY "Users can manage conversations in their business" ON public.assistant_conversations
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Assistant Messages Policies
CREATE POLICY "Users can manage assistant messages in their business" ON public.assistant_messages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.assistant_conversations c
            WHERE c.id = assistant_messages.conversation_id AND check_user_owns_business(c.business_id)
        )
    );

-- Business Memory Policies
CREATE POLICY "Users can manage business memory in their business" ON public.business_memory
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));

-- Pending Operations Policies
CREATE POLICY "Users can manage pending operations in their business" ON public.pending_operations
    FOR ALL USING (check_user_owns_business(business_id))
    WITH CHECK (check_user_owns_business(business_id));
