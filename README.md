# Vendora — Voice-First AI Business Assistant for Indian Retailers & Kirana Stores

> **Tagline:** *Your Business, Just a Conversation Away.*  
> **Built for:** Wispr × Scaler AI Hackathon

Vendora is a voice-first AI business management and accounting companion built for India's small merchants, kirana store owners, and local retailers.

Instead of navigating complex accounting software or manual paper ledgers, shopkeepers speak naturally in **Hindi, Gujarati, Hinglish, or English** to record sales, manage customer udhaar (credit khata), update inventory, analyze profits, send WhatsApp payment reminders, and scan wholesale bills.

---

## 🌟 Core Features & Capabilities

### 1. Voice-First Assistant Workspace (`/assistant`)
- **Hero Voice Orb (80–96px):** Bottom-center interactive mic orb with distinct `idle`, `listening` (real-time mic waveform), `thinking`, and `speaking` states, Spacebar/`M` shortcut, tap-to-interrupt TTS, optional hands-free mode, and subtle Web Audio chimes.
- **Zero-API Hybrid Multilingual NLU:** Understands Hindi, Gujarati, Hinglish, and English locally (`src/lib/assistant/nluEngine.ts`), including Devanagari/Gujarati numerals, spoken number words, compound multi-command sentences, and multi-turn conversational context—working completely offline without requiring an LLM API key, with optional Google Gemini enhancement (`GEMINI_API_KEY`).
- **Visual Answer Cards (`ResultCard`):** Replaces plain text replies with Indian `₹` formatted sales summaries, period-over-period delta badges, Cash/UPI/Credit stacked breakdown bars, 7-day SVG sparklines, customer udhaar ledger cards, inventory level bars, detected language tags (`EN` / `HI` / `GU` / `HINGLISH`), and one-tap contextual follow-up chips.
- **3-Zone Responsive Layout:** Desktop features a collapsible left chat history drawer, central conversational stream, and a live **Today Snapshot** right panel (`Today's Sales`, `Cash in Galla`, `Pending Udhaar`, `Low Stock Alerts`). Mobile adapts into a thumb-friendly single column with a top horizontal snapshot strip and sticky bottom mic orb.
- **Smart Time-Aware Empty State:** Category tabs (`Sales`, `Udhaar`, `Stock`, `Expenses`) plus Morning/Afternoon/Evening quick actions that execute on tap.

### 2. Financial Safety, Confirmations & Guardrails
- **Mandatory Human-in-the-Loop Confirmation:** All financial and inventory mutations (`CREATE_SALE`, `CREATE_CREDIT`, `CREATE_REPAYMENT`, `ADD_STOCK`, `REDUCE_STOCK`, `CREATE_EXPENSE`, `DELETE_*`) present an editable confirmation card (customer, item, amount, quantity, date, payment method) **before** saving.
- **5-Second Undo Toast:** Immediately after confirming a transaction, a 5-second toast appears allowing one-click rollback (`Undo`) if a mistake was made.
- **Horizon Guardrails & Friendly Clarifiers:** Prevents silent miscalculations on ambiguous or out-of-range queries (e.g., asking for `"last 7 years"` explicitly notifies the user of the 2-year 2-month store data horizon and offers tappable clarifiers like `"Did you mean last 7 days?"`).

### 3. Customer Udhaar Khata, Inventory, OCR & Reports
- **Customer & Udhaar Ledger (`/customers`):** Automated balance tracking from credit vs. repayment history and deep-linked `wa.me` WhatsApp payment reminders.
- **Inventory & Stock Tracking (`/inventory`):** SKUs, purchase/selling prices, units, stock movement logs, and low-stock reorder alerts.
- **Smart Invoice OCR (`/invoices`):** Gemini Vision purchase bill extraction with editable review before committing stock or expenses, plus a built-in Mahavir Wholesalers sample bill.
- **Analytics & Daily Closing Report (`/dashboard`, `/insights`, `/reports`):** Real-data KPIs, 7-day sales/expense charts, gross margin estimates, and printable evening galla tally sheet.
- **Light & Dark Theme Parity:** Retail Daylight (`#F7F6F2`) and Obsidian Charcoal (`#121210`) modes with forest-green accents (`#157347` / `#229963`).

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15.1.7 (App Router, Route Handlers, Standalone Build) |
| **Language** | TypeScript 5, React 19 |
| **UI & Motion** | Tailwind CSS 3, Framer Motion, Lucide React, Canvas Confetti |
| **Charts** | Inline SVG Sparklines & Recharts |
| **Voice & Speech** | Web Speech API (`SpeechRecognition`, `SpeechSynthesis`) + Web Audio API cues |
| **AI & NLU** | Local Hybrid Rule/Entity Engine + Optional Google Gemini (`@google/generative-ai`) |
| **Client Storage & Sync** | Dexie.js (IndexedDB) + `localStorage` + idempotency-key sync queue |
| **Cloud DB & Auth** | Supabase (PostgreSQL + Row Level Security + SSR Auth) |

---

## 🐳 Quick Start with Docker (`docker compose up`)

Vendora can be built and started immediately on a **fresh clone** using Docker Compose—no manual `.env` file is required to boot the app in Demo Mode:

```bash
git clone https://github.com/krishpatel-dev/Vendora.git
cd Vendora
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000) (automatically opens `/assistant`).

> If you want to pass cloud credentials to `docker compose up`, export them in your shell or create a `.env` file from `.env.example` before running `docker compose up --build`.

---

## ▲ Deploy to Vercel

Vendora builds natively on **Vercel** with zero required configuration (`next.config.ts` automatically disables `standalone` output when `VERCEL=1` is detected):

1. Go to [vercel.com/new](https://vercel.com/new) and import `https://github.com/krishpatel-dev/Vendora`.
2. Leave **Framework Preset** as `Next.js` (Build Command: `npm run build`, Install Command: `npm install`).
3. **(Optional)** Add environment variables from `.env.example` (`GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, etc.) in Vercel Project Settings → **Environment Variables**, or leave them blank to deploy immediately in Demo Mode.
4. Click **Deploy**.

---

## 💻 Local Development Setup (Without Docker)

### Prerequisites
- Node.js 20+
- npm

### 1. Clone & Install
```bash
git clone https://github.com/krishpatel-dev/Vendora.git
cd Vendora
npm install
```

### 2. Run in Development or Production Mode
```bash
# Development server
npm run dev

# Or production build & start
npm run build
npm run start
```

### 3. Run Automated Tests
```bash
npm test
```

---

## 🔐 Environment Variables & API Keys

Copy `.env.example` to `.env.local` (or `.env`) if configuring live Supabase sync or cloud Gemini Vision/NLU:

```bash
cp .env.example .env.local
```

| Variable | Required? | Purpose | Where to Get It |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Optional* | Supabase project URL for cloud PostgreSQL persistence & authentication | Supabase Dashboard → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional* | Public anonymous client key for browser/SSR Supabase queries | Supabase Dashboard → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Optional* | Alternate Supabase publishable key supported by the SSR/client helpers | Supabase Dashboard → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional* | Server-side privileged key used by `/api/sync` | Supabase Dashboard → Project Settings → API |
| `GEMINI_API_KEY` | Optional | Enables cloud Gemini NLU fallback and Vision Invoice OCR at `/api/assistant` & `/api/ocr` (local NLU works without it) | [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `SARVAM_API_KEY` | Optional | Reserved key placeholder for Indian speech cloud extension | [Sarvam AI](https://www.sarvam.ai/) |
| `OCR_API_KEY` | Optional | Optional external OCR fallback key (Gemini Vision is used by default) | Optional OCR provider |

*\*Note: All environment variables are optional for booting and evaluating core flows, because Vendora automatically runs in Demo Mode when Supabase/Gemini keys are unset or placeholders.*

---

## 🗄️ Database Schema (Supabase PostgreSQL)

The full relational schema with Row Level Security (RLS) policies is located at:
[`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)

Tables configured:
- `businesses` & `profiles`
- `customers` & `customer_transactions` (Udhaar khata ledger)
- `products` & `inventory_movements`
- `sales` & `sale_items`
- `expenses`
- `invoices` & `invoice_items`
- `payment_reminders`
- `daily_reports`

---

## 🧪 Core Flow Walkthrough (Evaluator Guide)

1. **AI Voice Assistant (`/assistant`):** Tap the hero Voice Orb (or any suggestion chip / type box) and test:
   - **Sales Query:** *"Total sales in last 7 days"* → Displays visual ₹ card, delta %, Cash/UPI/Credit stacked bar, sparkline, and follow-up chips.
   - **Write with Confirmation & Undo:** *"Ramesh ko 500 rupaye udhaar diye"* → Opens editable Confirmation Card for **Ramesh Patel**; click **Confirm & Save** → updates Today Snapshot live and shows a 5-second **Undo** toast.
   - **Ambiguous / Out-of-Range Query:** *"Total sales in last 7 years"* → Declines guessing silently, explains the 2-year 2-month limit, and suggests *"Did you mean last 7 days?"*.
   - **Out-of-Scope Error:** *"Total savings in life insurance"* → Shows a short friendly scope card with a sample phrase and **Retry**.
2. **Dashboard & Reports (`/dashboard`, `/reports`):** Verify sales/expense trends, top pending udhaar debtors, low-stock alerts, and the printable evening closing tally.
3. **Customers, Inventory & OCR (`/customers`, `/inventory`, `/invoices`):** Inspect updated balances, stock counts, WhatsApp reminders, and sample wholesale invoice OCR.

---

## 📌 Important Note on Database & Demo Dataset (9,955 Dummy Entries)

- **Supabase DB & Auth Already Connected:** Live Supabase PostgreSQL persistence (`/api/sync`, `supabase/migrations/001_initial_schema.sql`) and merchant authentication (`/login`, `/signup`, `AuthContext`, SSR middleware) are already connected and ready in this repository.
- **Why Local Dummy Data is Enabled by Default (`9,955` Entries):** Up until this stage, the application runs by default in **Demo Mode** on **9,955 locally generated realistic Kirana store dummy entries** (`src/lib/data/generateMockData.ts`):
  - **30** Customers (with realistic Indian retail khata notes & phone numbers)
  - **35** FMCG Kirana Products (with cost price, selling price, units, and reorder thresholds)
  - **7,200** Sales Invoices across the last 90 days (Cash, UPI, and Credit distributions)
  - **1,300** Store Expense Entries across 6 retail expense categories
  - **1,300** Customer Udhaar Credit & Repayment Ledger Transactions
  - **60** B2B Wholesale Vendor Invoices (`draft`, `verified`, `saved`)
  - **30** Daily Closing Summary Reports
- **Purpose:** This realistic pre-seeded dataset lets evaluators and our walkthrough video demonstrate and verify immediately—without manual data entry—that **every voice question asked to the AI assistant**, every CRUD confirmation/undo flow, and **every analytics chart and daily closing calculation** operates accurately on rich, realistic store data.
