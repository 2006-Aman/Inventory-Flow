<p align="center">
  <img src="Final%20Evaluation/public/logo.svg" alt="InventoryIQ Logo" width="80" />
</p>

<h1 align="center">📦 InventoryIQ — AI-Powered Inventory & Reorder Intelligence System</h1>

<p align="center">
  <em>A full-stack Inventory Management, Demand Forecasting & Reorder Point Intelligence platform built with React 18, Vite, Chart.js, Node.js, Express, and MongoDB.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white" />
</p>

<p align="center">
  <strong>Live Frontend (Vercel):</strong> <a href="https://inventory-flow-lemon.vercel.app">inventory-flow-lemon.vercel.app</a> &nbsp;|&nbsp;
  <strong>Backend API (Render):</strong> <a href="https://inventory-backend-y8nj.onrender.com/api/health">inventory-backend-y8nj.onrender.com</a>
</p>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#-tech-stack)
- [Project Architecture](#-project-architecture)
- [How to Run the Project](#-how-to-run-the-project)
- [Folder Structure](#-folder-structure)
- [Application Flow (Flowcharts)](#-application-flow-flowcharts)
- [Pages & Features](#-pages--features)
- [KPI Cards — How They Are Calculated](#-kpi-cards--how-they-are-calculated)
- [Reorder Point — How It Works](#-reorder-point--how-it-works)
- [Demand Forecasting Engine](#-demand-forecasting-engine)
- [Data Flow Architecture](#-data-flow-architecture)
- [Step-by-Step Usage Guide](#-step-by-step-usage-guide)
- [Full Example Walkthrough](#-full-example-walkthrough)
- [API Endpoints](#-api-endpoints)
- [License](#-license)

---

## 🌟 Overview

**InventoryIQ** is an intelligent inventory management system that helps businesses:

- **Track products** with real-time stock levels, pricing, and categories
- **Record sales** and automatically decrement stock
- **Forecast demand** using advanced statistical models (EWMA, Holt's, TSB)
- **Calculate reorder points** dynamically based on actual sales data
- **Generate reports** with revenue, profit, and performance analytics
- **Visualize data** through 10+ interactive Chart.js dashboards

> **Key Innovation:** The system uses a **Hybrid Forecast Engine** that automatically classifies each product's demand pattern (Stable / Trending / Intermittent) and selects the optimal forecasting algorithm — no manual configuration needed.

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend (`Final Evaluation/`)** | React 18, Vite 6, React Router v6 | Persistent SPA shell (`AppShell`), Context API (`AuthContext`, `DataContext`), portals, shimmer skeletons |
| **Styling & Icons** | CSS3 (Dark & Light Themes), Phosphor Icons (`@phosphor-icons/react`) | Responsive glassmorphic UI, full-screen blurred modals, theme switching |
| **Data Visualization** | Chart.js 4 (`react-chartjs-2`) | Line, Bar, Doughnut, Radar, Gauge, and 12 KPI Sparklines |
| **Backend (`CE-2/`)** | Node.js, Express 4.21 | REST API, JWT auth middleware, Multer file uploads, Hybrid Forecast controller |
| **Database** | MongoDB + Mongoose 8.9 | Persistent storage for Users, Products, Categories, and SaleRecords |
| **Security & Uploads** | `jsonwebtoken`, `bcryptjs`, `multer` | JWT Bearer authentication, password hashing, product image uploads (`/uploads/products/`) |
| **Phase 1 Archive (`CE-1/`)** | HTML5, CSS3, Vanilla JS (ES6+) | Original Phase 1 static multi-page frontend |
| **Deployment** | Vercel + Render | React SPA on Vercel (`Final Evaluation`), Express API on Render |

---

## 🏗 Project Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                       InventoryIQ Full Stack                         │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   ┌──────────────┐   ┌──────────────┐   ┌────────────────────────┐   │
│   │  Landing &   │   │  AuthContext │   │   Persistent AppShell  │   │
│   │  Login/Signup│──▶│  JWT Session │──▶│  Sidebar + Topbar      │   │
│   └──────────────┘   └──────────────┘   └───────────┬────────────┘   │
│                                                     │ <Outlet />     │
│         ┌─────────────────┬───────────────┬─────────┼─────────┐      │
│         ▼                 ▼               ▼         ▼         ▼      │
│   ┌──────────┐      ┌──────────┐    ┌──────────┐ ┌────────┐ ┌─────┐  │
│   │Dashboard │      │Inventory │    │  Sales & │ │Forecast│ │Rpts │  │
│   │12 KPIs   │      │Add/Edit/ │    │ Invoices │ │&Alerts │ │&Anly│  │
│   │& Charts  │      │Delete    │    │          │ │        │ │     │  │
│   └────┬─────┘      └────┬─────┘    └────┬─────┘ └───┬────┘ └──┬──┘  │
│        └─────────────────┴───────────────┴───────────┴─────────┘     │
│                                  │                                   │
│                                  ▼                                   │
│   ┌──────────────────────────────────────────────────────────────┐   │
│   │      DataContext Cache + API Layer (src/api/apiClient.js)    │   │
│   │   authApi │ productApi │ salesApi │ categoryApi │ forecastApi │   │
│   └──────────────────────────────┬───────────────────────────────┘   │
│                                  │ HTTPS + Bearer JWT                │
│                                  ▼                                   │
│   ┌──────────────────────────────────────────────────────────────┐   │
│   │        CE-2 Express API + Hybrid Forecast Engine             │   │
│   │   MongoDB (User, Product, Category, SaleRecord) + /uploads   │   │
│   └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 How to Run the Project

### Prerequisites

- **Node.js** (v18 or higher) — [Download](https://nodejs.org/)
- A modern web browser (Chrome, Edge, Firefox)
- Optional (for local backend): MongoDB Atlas / local MongoDB instance

### Option 1: Run React Frontend Locally (Connected to Deployed Render Backend)

```bash
git clone https://github.com/2006-Aman/Inventory-Flow.git
cd "Inventory-Flow/Final Evaluation"
npm install
```

Create `.env` inside `Final Evaluation/` (or copy `.env.example`):

```env
VITE_API_URL=https://inventory-backend-y8nj.onrender.com
```

Start the Vite development server:

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Option 2: Run Full Stack Locally (`CE-2` Backend + `Final Evaluation` Frontend)

**Terminal 1 — Backend (`CE-2/`):**
```bash
cd "Inventory-Flow/CE-2"
npm install
# Configure CE-2/.env using CE-2/.env.example (PORT=5000, MONGO_URI, JWT_SECRET)
npm start
```
Backend runs at **`http://localhost:5000`** (`/api/health`).

**Terminal 2 — Frontend (`Final Evaluation/`):**
Update `Final Evaluation/.env` to:
```env
VITE_API_URL=http://localhost:5000
```
Then run:
```bash
cd "Inventory-Flow/Final Evaluation"
npm run dev
```

> **Production Build:** `cd "Final Evaluation" && npm run build` outputs the optimized bundle to `Final Evaluation/dist/`.

---

## 📁 Folder Structure

```
Inventory-Flow/
├── Final Evaluation/               # React 18 + Vite 6 Production SPA
│   ├── public/
│   │   └── logo.svg                # Favicon & brand mark
│   ├── src/
│   │   ├── api/
│   │   │   ├── apiClient.js        # Fetch wrapper with JWT header & response unwrapping
│   │   │   ├── authApi.js          # Login, register, getMe, profile/password APIs
│   │   │   ├── productApi.js       # Product CRUD + FormData image upload
│   │   │   ├── salesApi.js         # Sales CRUD & /api/sales/stats
│   │   │   ├── categoryApi.js      # Category CRUD
│   │   │   ├── forecastApi.js      # /api/forecast, /alerts, /product/:id, /simulate
│   │   │   └── userApi.js          # User profile endpoints
│   │   ├── context/
│   │   │   ├── AuthContext.jsx     # JWT session state & auth actions
│   │   │   └── DataContext.jsx     # Shared cache, request deduplication & sync
│   │   ├── components/
│   │   │   ├── AppShell.jsx        # Persistent Sidebar + Topbar + <Outlet /> + progress bar
│   │   │   ├── MainLayout.jsx      # Page title registration wrapper
│   │   │   ├── ProtectedRoute.jsx  # Auth route guard
│   │   │   ├── Sidebar.jsx         # Navigation menu, alert badge & forecast engine ring
│   │   │   ├── Topbar.jsx          # Search, live clock, theme toggle, notifications, user menu
│   │   │   ├── InvoiceModal.jsx    # Printable GST tax invoice preview modal (createPortal)
│   │   │   ├── ConfirmDeleteModal.jsx # Blurred delete modal with product image, loader & tick
│   │   │   └── SkeletonLoaders.jsx # Amazon-style shimmer loading skeletons
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx     # Animated splash & entry redirect
│   │   │   ├── LoginPage.jsx       # Sign in with demo credentials support
│   │   │   ├── SignupPage.jsx      # User registration
│   │   │   ├── DashboardPage.jsx   # 12 KPIs, sparklines, 5 charts, bubbles, low stock table
│   │   │   ├── InventoryPage.jsx   # Catalog table, filters, Edit/Stock/Delete modals
│   │   │   ├── AddProductPage.jsx  # Add/Edit product + Multer image upload + live ROP preview
│   │   │   ├── SalesPage.jsx       # Record POS sale + Today's performance
│   │   │   ├── SalesHistoryPage.jsx# Sales ledger, filters, CSV export, Invoice & Delete modals
│   │   │   ├── InvoicesPage.jsx    # Tax invoice directory & printable PDF preview
│   │   │   ├── ReorderPage.jsx     # Stock health KPIs, reorder alerts & instant restock modal
│   │   │   ├── ForecastPage.jsx    # Hybrid forecast charts, What-If Simulator & CSV export
│   │   │   ├── AnalyticsPage.jsx   # Valuation, turnover, day-of-week & stock health charts
│   │   │   ├── ReportsPage.jsx     # Custom date range P&L reports & CSV export
│   │   │   ├── ProfilePage.jsx     # Account profile & password management
│   │   │   ├── SettingsPage.jsx    # Store preferences, tax/currency, JSON backup/restore
│   │   │   └── HelpPage.jsx        # Interactive FAQ & documentation
│   │   ├── styles/                 # Scoped page CSS + dark/light theme variables
│   │   └── utils/                  # forecastEngine.js, reorderPoint.js, helpers.js, chartTheme.js
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json                 # SPA rewrite rules for Vercel
│   └── vite.config.js
│
├── CE-2/                           # Phase 2 Backend (Node.js + Express + MongoDB)
│   ├── config/db.js                # MongoDB connection setup
│   ├── controllers/                # auth, product, sale, category, forecast, user controllers
│   ├── middleware/                 # authMiddleware (protect/optionalAuth), uploadMiddleware (Multer)
│   ├── models/                     # User, Product, Category, SaleRecord Mongoose schemas
│   ├── routes/                     # REST endpoints (/api/auth, /products, /sales, /categories, /forecast, /users)
│   ├── test/                       # Automated API & Phase 2 tests
│   ├── uploads/                    # Multer uploaded product images
│   ├── server.js                   # Express server + CORS + initial demo seeding
│   └── package.json
│
├── CE-1/                           # Phase 1 Legacy Vanilla HTML/CSS/JS Frontend
├── vercel.json
└── README.md
```

---

## 🔄 Application Flow (Flowcharts)

### 1. Complete User Journey

```mermaid
flowchart TB
    A["🌐 Open /<br/>(LandingPage.jsx)"] --> B{"Authenticated?"}
    B -->|No| C["🔐 Login / Signup<br/>(/login, /signup)"]
    B -->|Yes| D["📊 Dashboard<br/>(/dashboard via AppShell)"]
    C --> D

    D --> F["➕ Add Product (/add-product)"]
    D --> G["📋 Inventory (/inventory)"]
    D --> H["💰 Record Sale (/sales)"]
    D --> I["📈 Demand Forecast (/forecast)"]
    D --> J["🔔 Reorder Alerts (/reorder)"]
    D --> K["📑 Reports (/reports)"]
    D --> L["🧠 Analytics (/analytics)"]

    F --> G
    H --> M["MongoDB Stock Auto-Decrements"]
    M --> N{"Stock ≤ Reorder Point?"}
    N -->|Yes| O["⚠️ Reorder Alert Triggered"]
    N -->|No| P["✅ Stock Healthy"]
    O --> J
    J --> Q["📦 Instant Restock Modal"]
    Q --> G

    style A fill:#0ea5e9,color:#fff
    style D fill:#6366f1,color:#fff
    style O fill:#ef4444,color:#fff
    style P fill:#22c55e,color:#fff
```

### 2. Sales Transaction Flow

```mermaid
flowchart TD
    A["Open Sales Page (/sales)"] --> B["Select Product from Cached DataContext"]
    B --> C["Product Info Card Shows:<br/>Price, Stock, Profit/Unit, Status"]
    C --> D["Enter Quantity & Payment Method"]
    D --> E["Live Total Calculates:<br/>Total = Selling Price × Quantity<br/>Profit = (Selling - Cost) × Quantity"]
    E --> F["Click 'Complete & Save Sale'"]

    F --> G{"Client + Server Validation"}
    G -->|"Qty ≤ 0"| H["❌ Error: Quantity must be ≥ 1"]
    G -->|"Qty > Stock"| I["❌ 400 Error: Insufficient Inventory"]
    G -->|"Valid ✅"| J["POST /api/sales (CE-2 Express + MongoDB)"]

    J --> K["Deduct Product.currentStock in MongoDB"]
    K --> L["Create SaleRecord + Invoice Number"]
    L --> M["Check Reorder Point & Return Alert Status"]
    M --> N["refreshAll(true) Syncs DataContext & Sidebar Badge"]
    N --> O["✅ Sale Complete!"]

    style A fill:#8b5cf6,color:#fff
    style F fill:#0ea5e9,color:#fff
    style O fill:#22c55e,color:#fff
    style H fill:#ef4444,color:#fff
    style I fill:#ef4444,color:#fff
```

### 3. Forecast Engine Pipeline

```mermaid
flowchart TD
    A["📦 Load All Products"] --> B["💰 Load All Sales"]
    B --> C["For Each Product:<br/>Filter Product Sales"]

    C --> D["Build Observed Daily<br/>Demand Series<br/>(First Sale → Last Sale)"]
    D --> E["Cap Outliers<br/>(MAD-based capping)"]

    E --> F{"Classify Demand Pattern"}
    F -->|"≥35% Zero Days"| G["🔴 Intermittent<br/>→ TSB Model"]
    F -->|"Trend Slope ≥ 0.08"| H["🟡 Trending<br/>→ Holt's Model"]
    F -->|"Otherwise"| I["🟢 Stable<br/>→ EWMA Model"]

    G --> J["Calculate TSB Forecast<br/>demandEst × probability"]
    H --> K["Calculate Holt Forecast<br/>level + trend"]
    I --> L["Calculate EWMA Forecast<br/>α·Actual + (1-α)·Previous"]

    J --> M["avgDailyDemand"]
    K --> M
    L --> M

    M --> N["forecastDemand =<br/>avgDailyDemand × forecastDays"]
    N --> O["Calculate Reorder Point<br/>ROP = (Demand × LeadTime) + SafetyStock"]
    O --> P["Determine Stock Status<br/>In Stock / Low Stock / Reorder"]
    P --> Q["Calculate Confidence<br/>≥30 pts: High | ≥7 pts: Medium | Low"]
    Q --> R["📊 Return Forecast Result Object"]

    style F fill:#6366f1,color:#fff
    style G fill:#ef4444,color:#fff
    style H fill:#eab308,color:#000
    style I fill:#22c55e,color:#fff
    style R fill:#0ea5e9,color:#fff
```

### 4. Data Caching & Shell Strategy

```mermaid
flowchart LR
    A["Route Navigation / User Action"] --> B{"Cached in DataContext<br/>& Fresh?"}
    B -->|"Yes ✅"| C["Instant Render<br/>(Zero Sidebar Reload)"]
    B -->|"First Load ⏳"| D["Amazon-Style Shimmer<br/>Skeletons"]
    D --> E["Deduplicated API Call<br/>(CE-2 + MongoDB)"]
    E --> F["Populate Cache & Render ✅"]
    A -->|"Mutation (Add/Edit/Sale/Delete)"| G["Invalidate & Sync<br/>refreshAll(true)"]
    G --> F

    style B fill:#6366f1,color:#fff
    style C fill:#22c55e,color:#fff
    style D fill:#0ea5e9,color:#fff
```

---

## 📄 Pages & Features

| # | Page | Route | Component (`Final Evaluation/src/pages/`) | Description |
|---|------|-------|-------------------------------------------|-------------|
| 1 | **Landing Page** | `/` | `LandingPage.jsx` | Animated splash & smart auth redirect |
| 2 | **Login** | `/login` | `LoginPage.jsx` | JWT login with demo credentials |
| 3 | **Sign Up** | `/signup` | `SignupPage.jsx` | New user registration |
| 4 | **Dashboard** | `/dashboard` | `DashboardPage.jsx` | 12 KPIs, sparklines, 5 Chart.js charts, category bubbles, low stock table |
| 5 | **Inventory** | `/inventory` | `InventoryPage.jsx` | Product catalog with filters, Edit, Stock & Delete modals |
| 6 | **Add Product** | `/add-product` | `AddProductPage.jsx` | Product form with Multer image upload, auto SKU/barcode & live preview |
| 7 | **Record Sale** | `/sales` | `SalesPage.jsx` | POS sale entry with live total & stock validation |
| 8 | **Sales History** | `/sales-history` | `SalesHistoryPage.jsx` | Sales ledger, search/date filters, CSV export, Invoice & Delete modals |
| 9 | **Invoices** | `/invoices` | `InvoicesPage.jsx` | Itemized GST tax invoice ledger & printable PDF modal |
| 10 | **Reorder Alerts** | `/reorder` | `ReorderPage.jsx` | Stock health KPIs, stockout countdown & instant restock modal |
| 11 | **Demand Forecast** | `/forecast` | `ForecastPage.jsx` | Hybrid forecast results, What-If Simulator & CSV export |
| 12 | **Analytics** | `/analytics` | `AnalyticsPage.jsx` | Valuation, turnover, day-of-week & stock health analytics |
| 13 | **Reports** | `/reports` | `ReportsPage.jsx` | P&L KPIs, daily/category charts, monthly & top products tables |
| 14 | **Profile** | `/profile` | `ProfilePage.jsx` | Account profile & password management |
| 15 | **Settings** | `/settings` | `SettingsPage.jsx` | Currency, tax rate, theme toggle, JSON backup/restore |
| 16 | **Help** | `/help` | `HelpPage.jsx` | In-app documentation & FAQ |

---

## 📊 KPI Cards — How They Are Calculated

### Dashboard KPIs (12 Cards)

The dashboard renders **12 real-time KPI cards** with mini sparkline charts. Here's exactly how each one is calculated:

#### Grid 1 — Primary Metrics

| KPI Card | Formula | Code Logic |
|----------|---------|------------|
| **Total Products** | `allProducts.length` | Count of all products in the database |
| **Inventory Value** | `Σ (stock × sellingPrice)` for each product | Sum of `(stock × sellingPrice)` across all products |
| **Today's Sales** | `Σ revenue` for sales where `date = today` | Filters sales by today's date, sums revenue |
| **30-Day Revenue** | `Σ (quantity × sellingPrice)` for all sales | Total revenue across all sales records |
| **30-Day Profit** | `Σ (quantity × (sellingPrice − costPrice))` | Total profit using per-unit margin × quantity |
| **Avg Daily Demand** | `totalUnits ÷ 30` | Total units sold divided by 30 days |

#### Grid 2 — Operational Metrics

| KPI Card | Formula | Code Logic |
|----------|---------|------------|
| **Orders Logged** | `allSales.length` | Total count of all sale transactions |
| **Forecast Accuracy** | `(1 − (|actual − forecast| ÷ max(actual, forecast))) × 100` | WAPE variance model over last 7 days |
| **Items Running Low** | Count where `stock ≤ reorderPoint AND stock > 0` | Products below reorder threshold but not zero |
| **Out of Stock** | Count where `stock === 0` | Products with zero inventory |
| **Upcoming Reorders** | `lowCount + outOfStockCount` | Sum of low stock + out of stock items |
| **Business Health** | `(safeProducts ÷ totalProducts) × 100` | Percentage of products above reorder point |

### How Forecast Accuracy is Calculated

```
Forecast Accuracy (%) = (1 − Variance) × 100

Where:
  Variance = |Actual7dSales − Forecast7dDemand| ÷ max(Actual7dSales, Forecast7dDemand)

  Actual7dSales   = Total units sold in the last 7 days
  Forecast7dDemand = Σ (forecastDemand per product) from the forecast engine

  Result is clamped between 0% and 99.4%
  If no sales data exists → Accuracy = 0%
```

### Forecast Page KPIs (4 Cards)

| KPI Card | Formula |
|----------|---------|
| **7-Day Demand** | `Σ forecastDemand` across all products (7-day window) |
| **30-Day Demand** | `Σ (averageDailyDemand × 30)` across all products |
| **Reorder Alerts** | Count where `status = "Reorder"` or `stock ≤ reorderPoint` |
| **Forecast Accuracy** | Same WAPE model as dashboard |

### Reorder Page KPIs (4 Cards)

| KPI Card | Condition |
|----------|-----------|
| **Safe Stock** | `stock > reorderPoint AND stock > safetyStock` |
| **Low Stock** | `stock ≤ reorderPoint AND stock > safetyStock AND stock > 0` |
| **Critical** | `stock ≤ safetyStock AND stock > 0` |
| **Out of Stock** | `stock === 0` |

---

## 🎯 Reorder Point — How It Works

### The Formula

```
Reorder Point (ROP) = (Average Daily Demand × Lead Time) + Safety Stock
```

| Variable | Description | Source |
|----------|-------------|--------|
| **Average Daily Demand** | How many units sell per day on average | Calculated by the Forecast Engine (EWMA/Holt/TSB) |
| **Lead Time** | Days it takes for a supplier to deliver new stock | User input when adding a product (default: 0 days) |
| **Safety Stock** | Extra buffer to handle unexpected demand spikes | User input when adding a product (default: 0 units) |

### Example Calculation

```
Product: "Wireless Mouse"
  Average Daily Demand = 5.2 units/day  (calculated by EWMA from sales)
  Lead Time            = 3 days         (supplier delivery time)
  Safety Stock         = 10 units       (buffer for demand spikes)

  ROP = (5.2 × 3) + 10 = 15.6 + 10 = 26 units (rounded to 26)

  Meaning: When stock drops to 26 or below → TRIGGER REORDER ALERT
```

### Stock Status Decision Logic

```mermaid
flowchart TD
    A["Check Stock Level"] --> B{"Is stock a<br/>valid number?"}
    B -->|No| C["🔘 Unknown"]
    B -->|Yes| D{"Reorder Point > 0<br/>AND stock ≤ ROP?"}
    D -->|Yes| E["🔴 Reorder<br/>(Place order NOW)"]
    D -->|No| F{"Stock ≤<br/>Minimum Stock?"}
    F -->|Yes| G["🟡 Low Stock<br/>(Getting low)"]
    F -->|No| H["🟢 In Stock<br/>(Healthy level)"]

    style E fill:#ef4444,color:#fff
    style G fill:#eab308,color:#000
    style H fill:#22c55e,color:#fff
    style C fill:#6b7280,color:#fff
```

### How ROP Updates Dynamically

The Reorder Point is **not static** — it recalculates every time the Forecast or Reorder page loads:

1. The **Forecast Engine** runs on all products
2. It computes `averageDailyDemand` from actual sales history
3. It plugs this into the ROP formula: `(demand × leadTime) + safetyStock`
4. The result becomes the new, dynamic reorder point
5. Stock status is re-evaluated against this new ROP

---

## 🧠 Demand Forecasting Engine

### How the Hybrid Engine Works

The system doesn't use a single forecasting model. Instead, it **automatically classifies** each product's demand pattern and selects the best algorithm:

```mermaid
flowchart LR
    A["Sales Data"] --> B["Build Daily<br/>Demand Series"]
    B --> C["Cap Outliers<br/>(MAD Method)"]
    C --> D{"Classify Pattern"}

    D -->|"≥35% zero-demand days"| E["Intermittent"]
    D -->|"|Slope|/Mean ≥ 0.08"| F["Trending"]
    D -->|"Otherwise"| G["Stable"]

    E --> H["TSB Method<br/>(Teunter-Syntetos-Babai)"]
    F --> I["Holt's Double<br/>Exponential Smoothing"]
    G --> J["EWMA<br/>(Exponential Weighted<br/>Moving Average)"]

    style E fill:#ef4444,color:#fff
    style F fill:#eab308,color:#000
    style G fill:#22c55e,color:#fff
```

### Forecasting Models Explained

#### 1. EWMA (Stable Demand) — `calculateEWMA()`

Used when demand is relatively constant over time.

```
Formula:  S_t = α × Y_t + (1 − α) × S_{t-1}

Where:
  S_t   = Smoothed value at time t (forecast)
  Y_t   = Actual demand at time t
  α     = 0.3 (smoothing factor — higher = more weight on recent data)
  S_{t-1} = Previous smoothed value
```

#### 2. Holt's Double Exponential Smoothing (Trending Demand) — `calculateHoltForecast()`

Used when demand shows an upward or downward trend.

```
Level:   L_t = α × Y_t + (1 − α) × (L_{t-1} + T_{t-1})
Trend:   T_t = β × (L_t − L_{t-1}) + (1 − β) × T_{t-1}
Forecast: F = L_t + T_t

Where:
  α = 0.4  (level smoothing)
  β = 0.2  (trend smoothing)
```

#### 3. TSB Method (Intermittent Demand) — `calculateTSBForecast()`

Used for products that sell sporadically (many zero-demand days).

```
Probability: P_t = α_p × Occurrence_t + (1 − α_p) × P_{t-1}
Demand Size: D_t = α_d × Actual_t + (1 − α_d) × D_{t-1}  (only when Actual > 0)
Forecast: F = D_t × P_t

Where:
  α_d = 0.3  (demand size smoothing)
  α_p = 0.2  (probability smoothing)
  Occurrence = 1 if sold, 0 if not
```

### Outlier Detection (MAD Method)

Before forecasting, extreme spikes are capped using **Median Absolute Deviation**:

```
1. Sort all demand values
2. Find the Median
3. Calculate MAD = Median of |each value − Median|
4. Upper Limit = Median + (6 × MAD)
5. Any value above Upper Limit is capped to Upper Limit
```

### Confidence Rating

| Data Points (days of history) | Confidence Level |
|-------------------------------|-----------------|
| ≥ 30 days | 🟢 **High** |
| 7 – 29 days | 🟡 **Medium** |
| < 7 days | 🔴 **Low** |

---

## 🔀 Data Flow Architecture

### How Data Moves Through the System

```mermaid
sequenceDiagram
    participant U as User
    participant UI as React SPA (Final Evaluation)
    participant DC as DataContext Cache
    participant API as Express API (CE-2)
    participant DB as MongoDB

    U->>UI: Login / Open App
    UI->>API: POST /api/auth/login
    API->>DB: Verify User (bcryptjs)
    DB-->>API: User Document
    API-->>UI: Signed JWT Token
    UI->>DC: Preload Products, Sales, Categories, Forecast
    DC->>API: GET /api/products, /api/sales, /api/categories, /api/forecast
    API->>DB: Query Scoped Documents
    DB-->>API: Results
    API-->>DC: JSON Payload
    DC-->>UI: Instant Cached Render Across All Routes

    U->>UI: Record Sale / Edit / Restock / Delete
    UI->>API: POST / PUT / DELETE with Bearer JWT
    API->>DB: Atomic Stock Check & Update
    DB-->>API: Updated Document
    API-->>UI: Response + Alert Status
    UI->>DC: refreshAll(true)
```

### MongoDB Models (`CE-2/models/`)

- **`User` (`User.js`):** `firstName`, `lastName`, `name`, `email`, `password` (hashed via `bcryptjs`), `role` (`admin` / `user`)
- **`Category` (`Category.js`):** `name`, `description`, `status` (auto-synced when creating products with new categories)
- **`Product` (`Product.js`):** `name`, `sku` (unique), `barcode`, `currentStock`, `minimumStock`, `leadTimeDays`, `safetyStock`, `reorderPoint`, `price`, `costPrice`, `category`, `supplier`, `imageUrl`, `createdBy` + virtuals (`stock`, `sellingPrice`, `leadTime`, `status`)
- **`SaleRecord` (`SaleRecord.js`):** `productId`, `productName`, `productSku`, `quantity`, `sellingPrice`, `totalAmount`, `date`, `paymentMethod`, `customerName`, `invoiceNumber`, `createdBy`

---

## 📋 Step-by-Step Usage Guide

### Step 1: Sign Up & Login

1. Open the app → Click **"Get Started"** on the landing page
2. If first time → Click **"Create Account"** → Fill the registration form
3. Login with your email and password
4. You'll be redirected to the **Dashboard**

### Step 2: Add Products to Your Inventory

1. Go to **Add Product** (sidebar → "Add Product" or click ➕)
2. Fill in the product details:

   | Field | Description | Example |
   |-------|-------------|---------|
   | Product Name | Name of the item | "Wireless Mouse" |
   | Category | Product category | "Electronics" |
   | SKU | Auto-generated stock keeping unit | "E-WM7291" |
   | Barcode | Auto-generated barcode number | "8901234567890" |
   | Stock Quantity | Initial inventory count | 100 |
   | Cost Price | What you pay the supplier | ₹350 |
   | Selling Price | What the customer pays | ₹699 |
   | Minimum Stock | Low stock warning threshold | 5 |
   | Safety Stock | Extra buffer for emergencies | 10 |
   | Lead Time (days) | Supplier delivery time | 3 |

3. Click **"Save Product"** — the product is now in your inventory
4. The **Live Preview** panel shows you how the product card will look

### Step 3: Record Sales

1. Go to **Sales** page (sidebar → "Sales")
2. Select a product from the dropdown
3. The **Product Info Card** appears showing: Price, Stock, Profit/Unit, Status
4. Enter the quantity being sold
5. The **Live Total** updates in real-time:
   - Total Amount = Selling Price × Quantity
   - Total Profit = (Selling − Cost) × Quantity
6. Optionally enter customer name and date
7. Click **"Complete Sale"**
8. Stock is automatically decremented
9. If stock drops below Reorder Point → alert is triggered

### Step 4: Check Demand Forecasts

1. Go to **Demand Forecast** page
2. The **Hybrid Forecast Engine** automatically:
   - Analyzes all sales history for each product
   - Classifies demand pattern (Stable/Trending/Intermittent)
   - Selects the best forecasting model
   - Calculates 7-day and 30-day demand forecasts
3. View the **Forecast vs. Actual** chart
4. Check the **Product Breakdown Table** for per-product details
5. Export results as **CSV** for reporting

### Step 5: Monitor Reorder Alerts

1. Go to **Reorder Planning** page
2. View the 4 KPI cards: Safe / Low / Critical / Out of Stock
3. The table shows products that need reordering with:
   - Current Stock vs. Reorder Point
   - Recommended Order Quantity
   - Days Until Stockout
4. Click **"Restock"** to instantly add stock to a product

### Step 6: View Reports

1. Go to **Reports** page
2. Select a date range (30 days, 90 days, custom, all time)
3. View:
   - Total Revenue, Net Profit, Total Orders, Units Sold, Avg Order Value
   - Daily Revenue Bar Chart
   - Revenue by Category Doughnut Chart
   - Monthly Breakdown Table
   - Top Products Ranking Table
4. Export the report as **CSV**

---

## 🎬 Full Example Walkthrough

Here's a complete walkthrough — from adding a product to seeing forecasts:

### Scenario: You run a small electronics store

---

#### 1️⃣ Add a Product

Go to **Add Product** and enter:

```
Name:          Wireless Bluetooth Earbuds
Category:      Electronics
Stock:         50
Cost Price:    ₹800
Selling Price: ₹1,499
Minimum Stock: 5
Safety Stock:  8
Lead Time:     4 days
```

Click **Save Product** ✅

---

#### 2️⃣ Record Multiple Sales Over Several Days

**Day 1 (Aug 15):**

| Product | Qty | Customer | Revenue | Profit |
|---------|-----|----------|---------|--------|
| Bluetooth Earbuds | 5 | Rahul | ₹7,495 | ₹3,495 |

**Day 2 (Aug 16):**

| Product | Qty | Customer | Revenue | Profit |
|---------|-----|----------|---------|--------|
| Bluetooth Earbuds | 3 | Walk-in | ₹4,497 | ₹2,097 |

**Day 3 (Aug 17):**

| Product | Qty | Customer | Revenue | Profit |
|---------|-----|----------|---------|--------|
| Bluetooth Earbuds | 8 | Priya | ₹11,992 | ₹5,592 |

**Day 4 (Aug 18):**

| Product | Qty | Customer | Revenue | Profit |
|---------|-----|----------|---------|--------|
| Bluetooth Earbuds | 4 | Walk-in | ₹5,996 | ₹2,796 |

After these sales: **Stock = 50 − 5 − 3 − 8 − 4 = 30 units remaining**

---

#### 3️⃣ Check the Forecast

Go to **Demand Forecast** page. The engine calculates:

```
Daily Demand Series: [5, 3, 8, 4]  (over 4 observed days)

Pattern Classification:
  Zero Demand Ratio = 0%  (no zero-demand days)
  Trend Slope = very slight  → Classified as "Stable"
  Selected Model: EWMA (α = 0.3)

EWMA Calculation:
  S₀ = 5.00
  S₁ = 0.3 × 3 + 0.7 × 5.00 = 4.40
  S₂ = 0.3 × 8 + 0.7 × 4.40 = 5.48
  S₃ = 0.3 × 4 + 0.7 × 5.48 = 5.04

  Average Daily Demand = 5.04 units/day
  7-Day Forecast = 5.04 × 7 = 35.3 units
  30-Day Forecast = 5.04 × 30 = 151.2 units
```

---

#### 4️⃣ See the Reorder Point in Action

```
Reorder Point = (Avg Daily Demand × Lead Time) + Safety Stock
             = (5.04 × 4) + 8
             = 20.16 + 8
             = 28 units (rounded)

Current Stock = 30 units
ROP = 28 units

Since 30 > 28 → Status: "In Stock" ✅ (but very close to reorder!)
```

---

#### 5️⃣ One More Sale Tips the Balance

**Day 5 (Aug 19):** Sell 5 more units

```
New Stock = 30 − 5 = 25 units
ROP = 28 units

Since 25 ≤ 28 → Status: "Reorder" 🔴
```

Now the product appears in:
- ⚠️ Dashboard → "Items Running Low" KPI increments
- 🔔 Reorder Page → Product listed with recommended order quantity
- 📊 Forecast Page → Status pill shows "Low Stock"

---

#### 6️⃣ Restock the Product

Go to **Reorder Planning** → Click **"Restock"** on Bluetooth Earbuds:

```
Recommended Qty = ROP − currentStock + safetyStock
                = 28 − 25 + 8 = 11 units (at minimum)

Enter: 50 units to restock

New Stock = 25 + 50 = 75 units
Status: "In Stock" ✅
```

---

#### 7️⃣ Check Reports

Go to **Reports** page:

```
Total Revenue:    ₹29,980 (from 4 days of sales)
Net Profit:       ₹13,980
Total Orders:     4
Units Sold:       20
Avg Order Value:  ₹7,495
```

---

## 🔌 API Endpoints (`CE-2`)

| Group | Method & Endpoint | Description |
|-------|-------------------|-------------|
| **Health** | `GET /api/health` | Server & MongoDB connection health check |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | JWT registration, login, and session verification |
| **Products** | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` | Product CRUD with search/filter & Multer image upload (`image`) |
| **Sales** | `GET /api/sales`, `GET /api/sales/stats`, `GET /api/sales/:id`, `POST /api/sales`, `DELETE /api/sales/:id` | Stock-validated sale creation & stock-restoring deletion |
| **Categories** | `GET /api/categories`, `GET /api/categories/:id`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` | Category CRUD |
| **Forecast** | `GET /api/forecast`, `GET /api/forecast/alerts`, `GET /api/forecast/product/:id`, `POST /api/forecast/simulate` | Hybrid forecast overview, active reorder alerts & What-If Simulator |
| **Users** | `GET /api/users`, `GET /api/users/:id`, `POST /api/users`, `PUT /api/users/:id` | User profile management |

**Deployed Base URL:** `https://inventory-backend-y8nj.onrender.com`  
**Local Base URL:** `http://localhost:5000`

---

## 👤 Default Login Credentials

| Email | Password | Role |
|-------|----------|------|
| `demo@inventoryflow.com` | `password123` | Demo Admin (Pre-filled on `/login`) |
| `admin@inventoryflow.com` | `password123` | System Administrator |

---

## 🧩 Key Technical Details

### Multi-User Isolation & Auth
- Authenticated via JWT (`Authorization: Bearer <token>`) stored in `sessionStorage` (`AuthContext.jsx`)
- Standard users see only their own products and sales (`createdBy: req.user._id`)
- Demo/Admin accounts (`demo@inventoryflow.com`, `admin@inventoryflow.com`) include shared/demo catalog items

### Persistent SPA Shell, Caching & UX
- **Zero Sidebar Reload:** `AppShell.jsx` keeps `Sidebar` and `Topbar` mounted around `<Outlet />` across all 13 protected routes
- **DataContext Caching:** Deduplicates concurrent requests and serves cached data immediately on navigation, auto-refreshing on mutations
- **Amazon-Style Shimmer Skeletons:** `SkeletonLoaders.jsx` displays animated shimmer placeholders during cold backend loads alongside a top route progress bar
- **Full-Screen Blurred Modals:** `Edit Product`, `Update Stock`, `InvoiceModal`, `Reorder Restock`, and `ConfirmDeleteModal` (with product image, loading spinner, and green tick state) render via `ReactDOM.createPortal` onto `document.body`

### Chart.js Visualizations (Dashboard)

| # | Chart | Type | Data Source |
|---|-------|------|-------------|
| 1 | Revenue & Demand Trend | Line (dual axis) | Daily sales revenue & units |
| 2 | Top Selling Products | Progress bars | Top 5 products by units sold |
| 3 | Stock Health Gauge | Doughnut (180°) | Healthy stock ratio % |
| 4 | Monthly Sales | Vertical bar | Last 6 months revenue |
| 5 | Category Valuation | Radar | Stock value by category |
| 6 | Category Bubbles | Orbit bubbles | Category sales share & revenue |
| 7 | Forecast vs. Actual | Line (dual) | Actual sales vs. moving average |
| 8 | Recent Sales Timeline | Scrollable feed | Latest 12 transactions |
| 9 | 12× Sparklines | Mini line charts | 7-day trend per KPI card |



<p align="center">
  <strong>Built with ❤️ by <a href="https://github.com/2006-Aman">Aman</a>, <a href="https://github.com/Himanshu151106">Himanshu Sidana</a></strong>
</p>
