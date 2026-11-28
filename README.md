# Vendora — Voice-First AI Business Assistant for Indian Retailers & Kirana Stores

> **Tagline:** *Your Business, Smarter Every Day.*  
> **Built for:** Scaler AI Hackathon

Vendora is an AI-powered, voice-first business management and accounting companion designed specifically for India's 60+ million small merchants, kirana store proprietors, wholesalers, and retail vendors.

Instead of navigating complex accounting software or manually keying in paper ledgers, shopkeepers can speak naturally in **Hindi, Hinglish, Gujarati, or English** to record sales, manage customer udhaar (credit), adjust inventory, send WhatsApp payment reminders, and scan wholesale bills.

---

## 🌟 Core Features & Capabilities

### 1. Voice-First AI Assistant (NLU & Speech)
- **Natural Multilingual Commands:** Speak naturally in Indian English, Hindi, Gujarati, or Hinglish:
  - *"Ramesh ko 500 rupaye udhaar diye"* (Records credit for Ramesh)
  - *"Aaj 2500 rupaye ki sale hui"* (Records counter sale)
  - *"Mera kitna stock bacha hai?"* (Checks inventory levels)
  - *"5 packets Maggi stock add karo"* (Restocks inventory)
  - *"Suresh ne 400 rupaye wapas diye"* (Records repayment)
  - *"Aaj ka total profit batao"* (Queries business margins)
  - *"Ramesh ko payment reminder bhejo"* (Prepares WhatsApp reminder)
- **Financial Safety Guarantee:** Never silently commits transactions. Always presents an explicit confirmation card with extracted entities (customer, amount, item, payment method) before committing records.
- **Spoken Confirmations (TTS):** Spoken feedback in Indian English, Hindi, or Gujarati.
- **Single Universal Voice Access:** Accessible via a persistent floating action button (FAB) at the bottom-right of every screen, optimized for both desktop and mobile retail workflows.

### 2. Customer & Udhaar (Credit) Khata Management
- **Automated Ledger Calculation:** Dynamic balances computed directly from credit vs. repayment transaction history.
- **Khata Statements:** Individual ledger history timelines for each customer with transaction dates and notes.
- **One-Click WhatsApp Reminders:** Deep-linked `wa.me` payment reminders prefilled with polite, respectful billing messages and outstanding amounts.

### 3. Inventory & Stock Tracking
- **Retail Catalog:** Tracks Cost Price, Selling Price, SKUs, Units, and Safety Thresholds.
- **Low Stock Warning Alerts:** Real-time alerts for fast-moving items running below reorder levels.
- **Quick Adjustments:** Rapid stock increase/decrease vouchers with audit trail.

### 4. Smart Invoice & Receipt OCR
- **Vision AI Extraction:** Upload photos of wholesale purchase bills or paper receipts.
- **Automatic Line-Item Detection:** Extracts vendor name, invoice date, line items, quantities, rates, and totals.
- **Human-in-the-Loop Review:** Editable verification screen before committing items to expenses or inventory stock.
- **Built-in Sample Bill:** Includes a sample Mahavir Wholesalers invoice for one-click testing.

### 5. AI Business Partner (Insights & Q&A)
- **Real-Data Business Intelligence:** Answers natural language questions based strictly on actual store data (*"Which product sells the most?"*, *"Who owes me the most money?"*, *"What were my highest expenses?"*). Zero hallucinated numbers.

### 6. Daily Closing Report (Evening Tally)
- **End-of-Day Reconciliation:** Cash in Drawer (Galla), Digital UPI (GPay/PhonePe), and Credit Extended vs. Recovered.
- **Gross Margin Estimation:** Estimates real gross profit based on wholesale purchase prices.
- **Printable Report:** Formal daily closing sheet formatted for printing or PDF export with proprietor sign-off block.

### 7. Dual Theme & Fluid Motion Architecture
- **Graphite Dark Mode:** Professional `#0B0C0E` dark instrument aesthetic with `#121317` surface cards, `#181A1F` raised controls, and `#EDEEF0` typography.
- **Retail Daylight Mode:** High-contrast crisp daylight styling with dark emerald accents (`#047857` / `emerald-700`).
- **Fluid Segmented Sliders:** Hardware-accelerated sliding selection pills (`layoutId`) for filter switches across Dashboard, Sales, Expenses, Customers, Inventory, and Reports.
- **Count-Up Number Animations:** Dynamic count-up tickers (`<AnimatedNumber>`) smoothly interpolating KPI values on date and category changes.

### 8. Offline-First Resilience (Zero-Setup Demo)
- Built with **IndexedDB** and **Dexie.js** with optimistic UI updates.
- Transactions generate unique `idempotency_key` identifiers to prevent double-entries upon reconnection.
- **Preloaded Realistic Kirana Dataset:** Comes ready with realistic Indian retail store data (Ramesh Patel, Suresh Sharma, Aashirvaad Atta, Maggi, Fortune Oil) for immediate zero-config testing.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router, Server Actions, Route Handlers) |
| **Language** | TypeScript (Strict mode) |
| **UI & Styling** | Tailwind CSS 3, Lucide React Icons |
| **Animations** | Framer Motion (Spring physics, layoutId sliders), Canvas Confetti |
| **Charts & Visualizations** | Recharts (Responsive animated Area & Bar charts) |
| **Voice & Speech** | Web Speech API (`SpeechRecognition` & `SpeechSynthesis`) |
| **Artificial Intelligence** | Google Gemini AI (`@google/generative-ai`), Vision OCR, Multilingual NLU |
| **Client Storage & Offline** | Dexie.js (IndexedDB) with offline synchronization queue |
| **Cloud Database & Auth** | Supabase (PostgreSQL with Row Level Security policies) |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.18+ or 20+
- npm or pnpm or yarn

### 1. Clone Repository & Install
```bash
git clone <repository-url>
cd "Scaler Hackathon"
npm install
```

### 2. Environment Setup (Optional for Demo Mode)
Vendora runs out of the box in **Offline-First Demo Mode** without requiring external credentials.

To enable live Google Gemini AI and Supabase synchronization:
```bash
cp .env.example .env.local
```

Configure your credentials in `.env.local`:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production
```bash
npm run build
npm run start
```

---

## 📁 Project Structure

```
├── public/                 # Static assets and icons
├── src/
│   ├── app/                # Next.js App Router pages
│   │   ├── assistant/      # Dedicated voice assistant view
│   │   ├── customers/      # Customers & Udhaar khata management
│   │   ├── dashboard/      # Executive KPIs, charts & quick actions
│   │   ├── expenses/       # Operational expense tracking & vouchers
│   │   ├── insights/       # AI business partner insights
│   │   ├── inventory/      # Product catalog & stock alerts
│   │   ├── invoices/       # Smart invoice & receipt OCR
│   │   ├── login/          # Merchant sign-in
│   │   ├── reports/        # Daily closing evening tally sheet
│   │   ├── sales/          # Counter billing & invoice records
│   │   ├── settings/       # Store profile, language & theme controls
│   │   └── signup/         # Store registration
│   ├── components/
│   │   ├── assistant/      # VoiceAssistantModal & speech interfaces
│   │   ├── layout/         # AppShell, Header, Sidebar
│   │   └── ui/             # AnimatedNumber, buttons & UI widgets
│   ├── lib/
│   │   ├── assistant/      # Intent parsing & execution engine
│   │   ├── context/        # AppContext (state, language, theme) & AuthContext
│   │   ├── data/           # Mock Kirana dataset & repository abstraction
│   │   ├── i18n/           # English, Hindi, and Gujarati translations
│   │   ├── offline/        # Dexie.js IndexedDB schema & sync worker
│   │   └── supabase/       # Supabase client & server instances
│   ├── types/              # TypeScript interfaces for database & assistant
│   └── utils/              # Supabase SSR helpers & middleware
├── supabase/
│   └── migrations/         # PostgreSQL schema with Row Level Security (RLS)
├── .env.example            # Environment variables template
└── README.md
```

---

## 🗄️ Database Setup (Supabase PostgreSQL)

The complete SQL migration script with Row Level Security (RLS) policies is located at:
[`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)

It configures tables for:
- `businesses` & `profiles`
- `customers` & `customer_transactions` (Khata ledger)
- `products` & `inventory_movements`
- `sales` & `sale_items`
- `expenses`
- `invoices` & `invoice_items`
- `payment_reminders`
- `daily_reports`

---

## 🧪 Evaluator Showcase Walkthrough

To experience the key capabilities of Vendora during evaluation:

1. **Dashboard:** Observe live financial metrics (Sales, Expenses, Profit, Udhaar, and Low Stock count). Switch between `Today`, `Yesterday`, and `Last 7D` to see the sliding pill and counting ticker.
2. **Record a Voice Sale:** Click the bottom-right **Voice Assistant** button (or click any quick suggestion chip):
   > *"Aaj 2500 rupaye ki sale hui"*
   - Vendora extracts `ADD_SALE` with ₹2,500.
   - Shows explicit confirmation card. Click **Confirm & Save**.
3. **Record Customer Udhaar (Credit):**
   > *"Ramesh ko 500 rupaye udhaar diye"*
   - Vendora resolves *Ramesh Patel* and extracts ₹500 credit. Confirm to save.
4. **Inspect Khata & Send Reminder:** Go to **Customers & Udhaar**. Notice Ramesh's balance has updated. Click **Reminder** to view the ready-to-send WhatsApp message.
5. **Smart Invoice OCR:** Navigate to **Invoice OCR**, click **Try Sample Kirana Bill (Mahavir Wholesalers)**, and verify the line items extracted by Gemini Vision.
6. **AI Business Advisor:** Open **Business Insights** and ask *"Which product sells the most?"* to receive answers computed directly from store records.
7. **Daily Closing Report:** Open **Daily Closing Report** to view the evening cash/UPI tally and preview the printable receipt.
8. **Theme Toggle:** Click the Sun/Moon toggle in the top header to seamlessly switch between Graphite Dark and Retail Daylight mode.

---

## 📄 License
MIT License. Built with ❤️ for the Scaler Hackathon.
