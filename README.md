# Sales Performance Dashboard

> A high-performance, Excel-like Sales Performance Dashboard with real-time reporting and quota management — Built as a **Sales Engineering Portfolio Project**.

![Sales Dashboard](https://img.shields.io/badge/Next.js-16.1-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)
![TanStack Table](https://img.shields.io/badge/TanStack%20Table-8.0-orange)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.0-06B6D4?logo=tailwindcss)

---

## 🎯 The Business Problem

Sales Managers at growing organizations struggle with **fragmented Excel spreadsheets**, leading to:

- ❌ Delayed visibility into quota attainment
- ❌ Manual recalculation errors
- ❌ No real-time performance insights
- ❌ Difficulty identifying at-risk reps early

---

## 💡 The Solution

**Sales Pulse Dashboard** — A centralized, real-time quota management system that provides:

- ✅ **Instant calculations** — Edit a quota and see Achievement % update immediately
- ✅ **Excel-like interface** — Click to edit cells, just like a spreadsheet
- ✅ **KPI visibility** — Team-wide metrics at a glance
- ✅ **Flexible reporting** — Toggle between Monthly and Annual views
- ✅ **Supabase backend** — PostgreSQL with Row Level Security

---

## 🚀 Key Features

### 1. Excel-Like Editable Grid
Click on any **Quota** cell to edit inline. Changes trigger instant recalculation of:
- Achievement Rate (%)
- Remaining Amount
- Performance Status

### 2. Real-Time KPI Cards
Visual dashboard cards showing:
- **Total Team Quota** — Annual target aggregate
- **Revenue Booked** — Closed Won deals sum
- **Team Attainment** — Overall % with color-coded status
- **At-Risk Reps** — Count of reps below 50% attainment

### 3. Dynamic View Modes
- **Monthly View** — Drill down into specific months with month selector
- **Annual View** — Aggregated yearly performance per rep

### 4. Performance Visualizations
- **Team Performance Trend** — Area chart showing Quota vs Actual
- **Rep Attainment Ranking** — Horizontal bar chart with color-coded thresholds

---

## 🛠️ Technical Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js App Router                    │
│  ┌─────────────────┐    ┌─────────────────────────────┐ │
│  │ Server Actions  │    │      Client Components       │ │
│  │  (Supabase)     │───▶│  SalesGrid + EditableCell   │ │
│  └─────────────────┘    │  KPICards + Charts          │ │
│           │             └─────────────────────────────┘ │
│           ▼                                              │
│  ┌─────────────────┐                                     │
│  │    Supabase     │                                     │
│  │   PostgreSQL    │                                     │
│  └─────────────────┘                                     │
└─────────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology | Why |
|-------|------------|-----|
| **Framework** | Next.js 16 (App Router) | Server + Client Component architecture |
| **Database** | Supabase (PostgreSQL) | Relational data, RLS, Realtime |
| **Data Grid** | TanStack Table v8 | Headless, free aggregation, custom rendering |
| **Charts** | Recharts | Responsive data visualizations |
| **Styling** | Tailwind CSS | Rapid, professional UI development |

---

## 📁 Project Structure

```
src/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx        # Main dashboard
│   │   └── loading.tsx     # Skeleton loader
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── sales-grid.tsx      # TanStack Table
│   ├── editable-cell.tsx   # Inline editing
│   ├── kpi-cards.tsx       # KPI cards
│   ├── view-toggle.tsx     # View switcher
│   └── performance-charts.tsx # Recharts
├── lib/
│   ├── supabase/
│   │   ├── client.ts       # Browser client
│   │   ├── server.ts       # Server client
│   │   └── actions.ts      # Server Actions
│   ├── mock-data.ts        # Fallback demo data
│   └── utils.ts
├── types/
│   ├── index.ts
│   └── database.ts         # Supabase types
└── supabase/
    └── schema.sql          # Database schema
```

---

## 🏃 Getting Started

### Prerequisites
- Node.js 18+
- Supabase account (free tier works)

### Installation

```bash
# Clone and install
git clone <repo-url>
cd monthly-report
npm install

# Configure Supabase
cp env.example .env.local
# Edit .env.local with your Supabase credentials
```

### Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Copy your project URL and anon key from Settings > API
3. Update `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Run the SQL schema in Supabase SQL Editor:
   - Open `supabase/schema.sql`
   - Paste into SQL Editor and run

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

> **Note:** The app works with mock data if Supabase is not configured.

---

## 🎤 Demo Script (For Interviews)

> *"Imagine you're a VP of Sales managing a team of 10 reps..."*

1. **The Problem Setup**
   > "Your team's quota data lives in scattered spreadsheets. You need to adjust Q1 targets and see the impact immediately."

2. **The Action**
   > "Watch as I update Sarah Chen's monthly quota from $67,500 to $90,000..."

3. **The Wow Moment**
   > "Notice how Achievement % recalculates instantly, AND the KPI cards update in real-time? That's optimistic UI — zero latency feedback."

4. **The Technical Close**
   > "This is backed by Supabase PostgreSQL with Server Actions for data persistence and Row Level Security for data governance."

---

## 🔐 Security Features

- **Row Level Security (RLS)** — Database-level access control
- **Server Actions** — Sensitive operations run on server only
- **Environment Variables** — Credentials never exposed to client

---

## 📝 License

MIT License — Built for educational and portfolio demonstration purposes.
