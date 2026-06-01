# SOP Platform — Next.js Migration

A full-stack SOP Maintenance & Methodology Management platform built with **Next.js 14**, **TypeScript**, **Tailwind CSS**, and **Turbo** (App Router). Migrated from the original React + Vite + Express stack.

---

## Tech Stack

| Layer       | Technology                              |
|-------------|------------------------------------------|
| Framework   | Next.js 14 (App Router)                 |
| Language    | TypeScript                              |
| Styling     | Tailwind CSS                            |
| Bundler     | Turbo (via `next dev --turbo`)          |
| Database    | PostgreSQL                              |
| Auth        | JWT (jose) + bcryptjs — cookie-based    |
| File Upload | Next.js native FormData + fs/promises   |
| Excel       | xlsx (SheetJS)                          |

---

## Roles

| Role       | Access                                                                 |
|------------|------------------------------------------------------------------------|
| **Admin**  | Full access: Roadmap CRUD, User Management, All Content overview      |
| **SME**    | Read-only Roadmap/SOP view + Create content + Assign reviewer         |
| **Reviewer** | Read-only Roadmap view + Review Queue (approve/reject assigned docs) |

---

## Execution Steps

### Prerequisites

- **Node.js** 18.x or higher
- **PostgreSQL** 14+ running locally (or via Docker)
- **npm** or **yarn**

---

### Step 1 — Clone / Extract the project

```bash
cd ~/your-projects
unzip sop-nextjs.zip
cd sop-nextjs
```

---

### Step 2 — Install dependencies

```bash
npm install
```

---

### Step 3 — Set up PostgreSQL database

**Option A: Local PostgreSQL**

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE sop_platform;"

# Run the schema (creates all tables)
psql -U postgres -d sop_platform -f database/schema.sql
```

**Option B: Docker (quick)**

```bash
docker run --name sop-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgrespassword \
  -e POSTGRES_DB=sop_platform \
  -p 5432:5432 \
  -d postgres:15

# Wait 5 seconds, then run schema
psql -U postgres -h localhost -d sop_platform -f database/schema.sql
```

---

### Step 4 — Configure environment

```bash
# Copy the example env file
cp .env.example .env.local

# Edit .env.local with your values:
nano .env.local
```

`.env.local` contents:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgrespassword
DB_NAME=sop_platform
JWT_SECRET=your-super-secret-key-minimum-32-characters
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

> **Important**: Change `JWT_SECRET` to a strong random string in production.

---

### Step 5 — Seed demo users

```bash
node database/seed.js
```

This creates:

| Role     | Email                      | Password    |
|----------|---------------------------|-------------|
| Admin    | admin@kaartech.com        | admin123    |
| SME      | sme@kaartech.com          | sme123      |
| Reviewer | reviewer1@kaartech.com    | review123   |
| Reviewer | reviewer2@kaartech.com    | review123   |

---

### Step 6 — Run the development server

```bash
# With Turbo (recommended — fast HMR)
npm run dev

# The app will be available at:
# http://localhost:3000
```

---

### Step 7 — Login

Go to `http://localhost:3000` — it will redirect to `/login`.

- **Admin** → `admin@kaartech.com` / `admin123` → redirects to `/admin`
- **SME** → `sme@kaartech.com` / `sme123` → redirects to `/sme`
- **Reviewer** → `reviewer1@kaartech.com` / `review123` → redirects to `/reviewer`

---

## Workflow

### Admin
1. Log in → **Roadmap & SOPs** tab: Create roadmaps, add entities/tasks, link accelerators, import Excel
2. **User Management** tab: Create SME and Reviewer accounts
3. **All Content** tab: View all content submissions across all users

### SME
1. Log in → **Roadmap & SOPs** tab: Browse all roadmaps (read-only), view SOPs, accelerators
2. **My Content** tab: Click **Create Content** → fill details → select a reviewer by name/email → upload file → **Save as Draft**
3. Click **Submit for Review** to send to the assigned reviewer

### Reviewer
1. Log in → **Review Queue** tab: See all content assigned to you with status badges
2. Click **Review** on any submitted item → read the content and file → add notes → **Approve** or **Reject**
3. **View Roadmap** tab: Browse roadmaps for reference during review

---

## Production Build

```bash
npm run build
npm run start
```

---

## Project Structure

```
sop-nextjs/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Root redirect by role
│   ├── globals.css             # Tailwind + global styles
│   ├── login/page.tsx          # Login page
│   ├── admin/                  # Admin portal
│   │   ├── layout.tsx
│   │   └── page.tsx            # Roadmap + User Management + Content overview
│   ├── sme/                    # SME portal
│   │   ├── layout.tsx
│   │   └── page.tsx            # Roadmap view + My Content + Create/Submit
│   ├── reviewer/               # Reviewer portal
│   │   ├── layout.tsx
│   │   └── page.tsx            # Review queue + Approve/Reject + Roadmap view
│   └── api/                    # API routes (Next.js App Router)
│       ├── auth/login/         # POST login
│       ├── auth/logout/        # POST logout
│       ├── entities/           # GET tree, POST create
│       ├── entities/[id]/      # GET, PATCH, DELETE
│       ├── entities/[id]/accelerators/         # POST link URL
│       ├── entities/[id]/accelerators/upload/  # POST upload file
│       ├── folders/            # GET, POST
│       ├── folders/[id]/       # PATCH, DELETE
│       ├── import/excel/       # POST import
│       ├── import/excel/preview/ # POST preview headers
│       ├── users/              # GET list, POST create
│       ├── contents/           # GET filtered by role, POST create
│       ├── contents/[id]/      # GET, PATCH, DELETE
│       └── contents/[id]/review/ # POST approve/reject
├── components/
│   └── shared/
│       ├── RoadmapWorkspace.tsx  # Main tree/entity UI (admin + sme)
│       ├── TopBar.tsx
│       ├── Toast.tsx
│       ├── EntityModal.tsx
│       ├── AcceleratorModal.tsx
│       ├── FolderModal.tsx
│       └── ImportExcelModal.tsx
├── lib/
│   ├── db.ts                   # PostgreSQL pool
│   ├── auth.ts                 # JWT sign/verify/session
│   └── tree.ts                 # Tree utilities
├── types/index.ts              # TypeScript types
├── middleware.ts               # Route protection by role
├── database/
│   ├── schema.sql              # Full DB schema
│   └── seed.js                 # Demo user seeder
├── tailwind.config.ts
├── next.config.ts              # Turbo enabled
├── tsconfig.json
└── .env.local                  # Your environment variables
```
