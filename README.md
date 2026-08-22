# 💰 Smart Expense Tracker

A modern full-stack expense management system built for a final-year ISE project.
Track income & expenses, auto-categorize transactions, set monthly budgets, get
overspending alerts, visualize spending with interactive charts, and predict next
month's expenses using Machine Learning (Linear Regression).

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 Authentication | Register/Login with JWT (access tokens), bcrypt password hashing |
| 📊 Dashboard | Income/Expense/Balance/Savings-rate cards, monthly trend & category charts |
| 💵 Transactions | Full CRUD for income & expenses with search, filters, pagination |
| 🏷️ Categories | Custom categories with color & icon; smart keyword-based **auto-categorization** |
| 🎯 Budgets | Monthly per-category budget limits with live progress bars |
| 🚨 Alerts | Warning (>80% used) and Exceeded (>100%) overspending alerts |
| 🤖 ML Prediction | Predicts next month's spend per category (scikit-learn Linear Regression) |
| 📄 Reports | Monthly/yearly analytics + CSV export of all transactions |
| 👤 Profile | Update name/currency, change password |

## 🛠️ Tech Stack

- **Frontend:** React 18 + Vite + Tailwind CSS + Recharts + Axios + React Router
- **Backend:** Python FastAPI + SQLAlchemy ORM + Pydantic
- **Database:** MySQL 8 (SQLite fallback for quick demo)
- **Auth:** JWT (PyJWT) + bcrypt
- **ML:** scikit-learn `LinearRegression`

### 🎨 Design System ("Ledgerline" UI)

Built following anti-slop frontend guidelines:

- **Type:** Outfit Variable (UI/display) + JetBrains Mono Variable (all numerals, tabular figures)
- **Icons:** Phosphor (`@phosphor-icons/react`), one family project-wide
- **Palette:** warm stone neutrals + a single emerald accent; green/red only as data semantics
- **Theming:** token-based light & dark mode (CSS variables on `[data-theme]`), respects
  `prefers-color-scheme`, manual toggle persisted in localStorage
- **Radius rule:** controls 10px, cards 16px, pills full — applied consistently
- **States:** layout-matching skeleton loaders, composed empty states, inline form errors,
  tactile `active:scale` feedback, reduced-motion support

## 📁 Folder Structure

```
smart-expense-tracker/
├── backend/
│   ├── app/
│   │   ├── main.py                 # App entry, CORS, router registration
│   │   ├── config.py               # Env settings
│   │   ├── database.py             # SQLAlchemy engine/session
│   │   ├── models.py               # User, Category, Transaction, Budget
│   │   ├── schemas.py              # Pydantic request/response models
│   │   ├── deps.py                 # get_db, get_current_user (JWT)
│   │   ├── security.py             # bcrypt hashing + JWT create/decode
│   │   ├── routers/
│   │   │   ├── auth_routes.py      # /api/auth/*
│   │   │   ├── users_routes.py     # /api/users/*      (profile)
│   │   │   ├── categories_routes.py# /api/categories/*
│   │   │   ├── transactions_routes.py # /api/transactions/*
│   │   │   ├── budgets_routes.py   # /api/budgets/*
│   │   │   ├── analytics_routes.py # /api/analytics/*
│   │   │   ├── predictions_routes.py# /api/predictions/*
│   │   │   └── reports_routes.py   # /api/reports/export.csv
│   │   └── services/
│   │       └── categorizer.py      # Keyword auto-categorization
│   ├── seed.py                     # Demo data generator
│   ├── schema.sql                  # Raw MySQL DDL (for viva/report)
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/client.js           # Axios instance + JWT interceptor
    │   ├── context/AuthContext.jsx # Global auth state
    │   ├── components/             # Layout, Sidebar, StatCard, Charts...
    │   └── pages/                  # Login, Register, Dashboard, ...
    └── ...
```

## 🗄️ Database Schema

```
users(id PK, name, email UNIQUE, password_hash, currency, created_at)
categories(id PK, user_id FK→users, name, type[income|expense], color, icon)
transactions(id PK, user_id FK→users, category_id FK→categories NULL,
             type[income|expense], amount DECIMAL(12,2), description,
             tx_date DATE, payment_method, created_at)
budgets(id PK, user_id FK→users, category_id FK→categories,
        month CHAR(7) 'YYYY-MM', limit_amount DECIMAL(12,2),
        UNIQUE(user_id, category_id, month))
```

Full DDL: [`backend/schema.sql`](backend/schema.sql)

## 🔌 API Design (prefix `/api`)

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Create account (+ default categories) → JWT |
| POST | `/auth/login` | Login → JWT |
| GET | `/auth/me` | Current logged-in user |
| PUT | `/users/me` | Update profile (name, currency) |
| PUT | `/users/change-password` | Change password |
| GET/POST | `/categories` | List / create category |
| PUT/DELETE | `/categories/{id}` | Update / delete (blocked if in use) |
| GET | `/transactions?q&type&category_id&month&start_date&end_date&page` | Search/filter/paginate |
| POST | `/transactions` | Add (auto-categorizes if no category chosen) |
| PUT/DELETE | `/transactions/{id}` | Edit / delete |
| GET/POST | `/budgets?month=YYYY-MM` | List(with spent %) / upsert budget |
| PUT/DELETE | `/budgets/{id}` | Update / delete |
| GET | `/budgets/alerts?month=` | Overspend alert list |
| GET | `/analytics/summary?month=` | Income, expense, balance, savings rate |
| GET | `/analytics/category-breakdown?month=` | Donut chart data |
| GET | `/analytics/monthly-trend?year=` | 12-month income vs expense |
| GET | `/predictions/next-month` | 🤖 ML forecast per category |
| GET | `/reports/export.csv?start&end` | CSV download |

Auto docs: **http://localhost:8000/docs** (Swagger UI)

## 🚀 Setup & Run

### 1) Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows
pip install -r requirements.txt

copy .env.example .env           # edit DB credentials
# MySQL: create database first -> mysql -u root -p < schema.sql
# (or keep DATABASE_URL=sqlite:///./expense.db for a no-install demo)

uvicorn app.main:app --reload    # http://localhost:8000
python seed.py                   # optional demo data (demo@demo.com / demo123)
```

### 2) Frontend
```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

Login with `demo@demo.com` / `demo123` after seeding.

## 🧠 How the ML Prediction Works (viva explanation)

1. All expense transactions are grouped **per month** (`YYYY-MM`) per category,
   forming a time series (missing months filled with 0).
2. Months are encoded as `x = 0,1,2,...`; monthly totals are `y`.
3. A **Simple Linear Regression** `y = mx + c` is fitted per category and for the
   overall total using scikit-learn's `LinearRegression` (Least Squares).
4. Next month = `x = n`; the model outputs the predicted amount.
5. Model quality is reported via **R² score** (labelled Good/Moderate/Low).
6. If a user has < 3 months of data, it gracefully falls back to the 3-month average.

**Why Linear Regression?** Small data, interpretable, fast — ideal for personal
finance trends where explainability matters more than deep-learning accuracy.

## 🎤 Viva Talking Points

- REST API design with resource-based routes and proper status codes (400/401/409)
- Layered architecture: routers (controllers) → services → models (ORM)
- Security: bcrypt salted hashing, stateless JWT, ownership checks on every query
- Data-driven decisions: SQL aggregation for analytics, regression for forecasting
- UX polish: responsive Tailwind UI, skeleton-free loading states, alert banners
