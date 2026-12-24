# KNUST FindIt - Campus Lost & Found Platform
**Official Campus Lost and Found Platform for Kwame Nkrumah University of Science and Technology (KNUST)**  
*Developed by Team FindIt · Academic Year 2026/2027*

---

## 📌 Project Overview
**KNUST FindIt** connects students, faculty, hall porters, and KNUST Security Services into a unified system for reporting lost valuables, cataloging found items, verifying ownership claims, and completing secure physical handovers across campus.

### Key Features
- **Centralized Item Directory:** Filterable by campus location (Engineering Block B, Main Library, Unity Hall, Brunei, Shuttle Stops, etc.), category, and status (`open`, `claimed`, `returned`).
- **Smart Matching Engine:** Cross-references lost and found reports using an algorithm (Category: 40 pts, Location: 25 pts, Date proximity: 15 pts, Keywords: up to 20 pts). Pairs scoring $\ge 60\%$ trigger automatic match notifications.
- **Fraud-Resistant Claim Workflow:** Claimants submit secret identifying marks (min 20 characters) reviewed side-by-side by campus security administrators.
- **Administrative Portal:** Features a live claims queue, side-by-side evidence inspection, single-click approve/reject actions, and handover status management.
- **Client-Side Image Optimization:** Images are automatically compressed via HTML5 Canvas to under 150 KB, ensuring smooth performance on mobile phones and 3G networks.
- **One-Click Demo Switcher:** Navbar switcher enables instant toggling between Student personas and Security Administrators for presentations.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v20.12 or later)
- **npm** (v9.x or later)

### Installation
Dependencies are already configured. To install everything across both the client and server:
```bash
# 1. Install root dependencies (concurrently)
npm install

# 2. Install server dependencies
cd server
npm install
cd ..

# 3. Install client dependencies
cd client
npm install
cd ..
```

### Running the Application
From the root directory, run:
```bash
npm run dev
```
This command runs concurrently:
- **Client (Vite React):** `http://localhost:5173`
- **Backend API:** `http://localhost:3001/api/v1` (guide: [docs/api.md](docs/api.md))
- **Test the API in your browser (Swagger):** `http://localhost:3001/docs`

No database setup is needed locally: without a `DATABASE_URL`, the API uses a built-in PostgreSQL demo database in `server/.data/`, which only your computer can reach. Delete that folder to start fresh.

> **Note:** the page currently loaded by `client/index.html` does not use the API yet; it saves to the browser. The steps for connecting the frontend are at the end of [docs/api.md](docs/api.md).

Run the API tests with `npm test`.

*(Alternatively, you can run each service independently in separate terminal windows: `npm run server` and `npm run client`)*.

---

## ☁️ Deploying the API

1. Create a PostgreSQL database on your host.
2. Deploy the `server/` folder. Build: `npm ci --omit=dev`. Start: `npm start`. Health check: `/health`.
3. Set these in the host's settings page (explained in [server/.env.example](server/.env.example)): `NODE_ENV=production`, `DATABASE_URL`, `CORS_ORIGINS`, `PUBLIC_API_URL`, `TRUST_PROXY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. For password reset emails, also set `SMTP_URL` and `MAIL_FROM`.
4. Start it. Tables and the first admin are created automatically. Then remove `ADMIN_PASSWORD` from the settings.

**More admins:** the person signs up normally, then an existing admin finds them with `GET /admin/users` and calls `PATCH /admin/users/:id/role` with `{ "role": "admin" }`. Both can be done from `/docs`.

Demo accounts are never created in a database set through `DATABASE_URL`. Login limits are counted per running server, so run one instance.

---

## 👥 Demo Accounts (local only)

| Persona | Role | Email | Password | Details |
|---|---|---|---|---|
| **Kwame Mensah** | `student` | `kwame.mensah@st.knust.edu.gh` | `password123` | Computer Engineering, Unity Hall |
| **Ama Owusu** | `student` | `ama.owusu@st.knust.edu.gh` | `password123` | Business Administration, Africa Hall |
| **Kofi Boateng** | `student` | `kofi.boateng@st.knust.edu.gh` | `password123` | Electrical Engineering, Independence Hall |
| **Abena Asare** | `student` | `abena.asare@st.knust.edu.gh` | `password123` | Pharmacy, Queens Hall |
| **Security Admin** | `admin` | `admin.security@knust.edu.gh` | `adminpassword` | KNUST Security Directorate |
| **SRC Welfare** | `admin` | `src.welfare@knust.edu.gh` | `adminpassword` | SRC Union Welfare Committee |

> **Tip for Live Demos:** The top navigation bar includes a **"Demo: [Persona]"** quick switcher dropdown that allows switching between students and administrators instantly without typing passwords.

---

## 📁 Repository Structure

```
knust-findit/
├── package.json           # Root runner with concurrently scripts
├── client/                # Frontend Vite + React SPA
│   ├── index.html         # HTML template with Plus Jakarta Sans & JetBrains Mono
│   ├── vite.config.js     # Vite configuration with /api reverse proxy to 3001
│   ├── src/
│   │   ├── components/    # Reusable UI widgets
│   │   │   ├── Navbar.jsx          # Header with logo, notifications & demo switcher
│   │   │   ├── Footer.jsx          # Footer with campus drop-offs & hotlines
│   │   │   ├── ItemCard.jsx        # Responsive item card with badges
│   │   │   ├── SearchBar.jsx       # 300ms debounced search bar
│   │   │   ├── FilterPanel.jsx     # Campus location, category & status filters
│   │   │   ├── ClaimModal.jsx      # Secret proof ownership claim dialog
│   │   │   └── ProtectedRoute.jsx  # Student and Admin route guards
│   │   ├── pages/         # Application Views
│   │   │   ├── Home.jsx            # Landing page with stats & workflow
│   │   │   ├── Browse.jsx          # Item directory with URL-synced filters
│   │   │   ├── ItemDetail.jsx      # Detailed item view & smart match suggestions
│   │   │   ├── PostItem.jsx        # Lost/Found report form with canvas compression
│   │   │   ├── MyActivity.jsx      # Personal reports, claim tracking & matches
│   │   │   ├── Admin.jsx           # Security claims queue & item handover manager
│   │   │   ├── Login.jsx           # Login page with 1-click credentials
│   │   │   └── Signup.jsx          # Student registration form
│   │   ├── context/       # React Context Providers
│   │   │   ├── AuthContext.jsx          # Authentication state & localStorage session
│   │   │   ├── ItemsContext.jsx         # In-memory item store & matching trigger
│   │   │   └── NotificationsContext.jsx # 30s polling notifications engine
│   │   ├── services/      # External Services
│   │   │   ├── api.js              # Full REST API service wrapper
│   │   │   └── matching.js         # KNUST smart matching scoring algorithm
│   │   ├── utils/         # Helper functions & constants
│   │   │   ├── constants.js        # Standardized KNUST campus locations & categories
│   │   │   └── imageCompressor.js  # HTML5 Canvas client-side compressor (<150KB)
│   │   └── styles/        # CSS Architecture
│   │       ├── variables.css       # KNUST Green & Gold design tokens
│   │       ├── global.css          # Reset, base typography & button styles
│   │       └── components.css      # Component layouts & mobile-first media queries
├── server/                # Backend REST API (Express + PostgreSQL)
│   ├── server.js          # Startup
│   ├── .env.example       # Settings needed for deployment
│   ├── migrations/        # Database tables
│   ├── seed/demo.json     # Local demo data (6 users, 20 items, 9 claims, 5 notifications)
│   ├── src/               # Routes, login, permissions, matching, validation
│   └── test/              # Automated API tests
└── docs/                  # Project Deliverables
    ├── api.md             # API guide for the frontend team
    ├── proposal.md        # Original one-page project proposal
    ├── design-doc.md      # Comprehensive architecture & design document
    └── test-plan.md       # Full QA matrix and Calculator Story test cases
```

---

## 🧪 Testing the Sample User Flow ("The Calculator Story")

1. **Step 1:** Log in as **Kwame Mensah** (Student) using the quick-switcher or `/login`.
2. **Step 2:** Navigate to **Browse Items** (`/browse`) and search for `Casio` or select category `Calculator`.
3. **Step 3:** Open the found item `"Casio fx-991EX Calculator with Red Tape"` located at **Engineering Block B**.
4. **Step 4:** Click **"Claim This Item"**, enter your secret proof:
   > *"I can verify this calculator is mine because it has red tape on the back cover and my initials 'KM' scratched lightly under the stand clip."*
5. **Step 5:** Switch to **Security Admin** using the top demo switcher.
6. **Step 6:** Open the **Admin Portal** (`/admin`). The claim appears in the pending queue with side-by-side evidence inspection.
7. **Step 7:** Click **"Approve Claim"**. The item status changes to `claimed`, rival claims are rejected, and Kwame is notified.
8. **Step 8:** Under **Manage Campus Postings**, click **"Mark Returned"** once Kwame presents his student ID at the security desk.

---

## 🏆 Project Milestone Compliance

| Phase | Milestone | Status | Deliverables |
|---|---|---|---|
| **Phase 0** | Design & Setup | ✅ Completed | `docs/design-doc.md`, `docs/proposal.md`, `server/seed/demo.json` seed data |
| **Phase 1** | Foundation | ✅ Completed | React Router, `AuthContext`, Protected & Admin Routes, `api.js` |
| **Phase 2** | Core Items | ✅ Completed | Post Lost/Found form, Canvas compressor (<150KB), 300ms live search, filters |
| **Phase 3** | Full Workflow | ✅ Completed | Claim modal (min 20 chars proof), Admin review queue, 30s notifications polling |
| **Phase 4** | Smart Matching & QA | ✅ Completed | Algorithm scoring (category, location, date, keywords), `docs/test-plan.md` |
| **Phase 5** | Delivery Readiness | ✅ Completed | Production build verified (`dist/`), README setup guide, seed reset API |

