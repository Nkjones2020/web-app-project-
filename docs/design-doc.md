# KNUST FindIt - Design Document & System Architecture
**Course Project: Software Engineering / Web Application Development**  
**Date:** November 2026 · **Lead Author:** Nana Jones & Team FindIt

---

## 1. Executive Summary
**KNUST FindIt** is a campus lost-and-found web platform tailored specifically for the students, faculty, and administrative staff of Kwame Nkrumah University of Science and Technology (KNUST), Kumasi. The system replaces fragmented WhatsApp status updates, Telegram channels, and paper bulletin notices with a structured, verified, and automated recovery workflow.

---

## 2. Core Personas & Roles

| Persona | Role | Key Permissions & Responsibilities |
|---|---|---|
| **Student (Reporter/Claimant)** | `student` | Submit lost/found reports, upload compressed photos, search/filter directory, file proof-of-ownership claims, view AI smart matches. |
| **Finder** | `student` or campus staff | Report found items with physical drop-off details, receive notifications when claims are filed. |
| **KNUST Security Directorate** | `admin` | Inspect claimant proof side-by-side with item records, approve/reject claims, mark handover complete upon student ID presentation. |
| **SRC Welfare Committee** | `admin` | Manage student welfare cases, audit uncollected belongings, coordinate with hall porters. |

---

## 3. High-Level Architecture & Component Flow

```mermaid
flowchart TD
    User["Student / Finder / Staff"] -->|Vite + React SPA| Frontend["KNUST FindIt Frontend (Port 5173)"]
    Frontend --> AuthCtx["AuthContext (Session & Roles)"]
    Frontend --> ItemsCtx["ItemsContext (Directory & In-Memory Filters)"]
    Frontend --> NotifCtx["NotificationsContext (30s Polling)"]
    Frontend --> SmartMatch["Smart Matching Engine (Scoring Algorithm)"]

    Frontend -->|REST API Calls| Backend["Mock REST API Server (Port 3001)"]
    Backend --> DB[("server/db.json\n(Users, Items, Claims, Notifications)")]

    subgraph Security Checkpoint
        Admin["Security Directorate & SRC Welfare"] -->|Admin Portal| AdminDash["Review Queue & Handover Manager"]
        AdminDash -->|Approve/Reject| Backend
    end
```

---

## 4. Smart Matching Algorithm Details

The matching engine cross-references open `lost` and `found` reports across four signals:

$$\text{Total Score} = S_{\text{Category}} + S_{\text{Location}} + S_{\text{Date}} + S_{\text{Keywords}}$$

1. **Category Match ($S_{\text{Category}} = 40\text{ pts}$):**  
   Exact match on one of the 8 predefined campus categories (Phone, ID card, Calculator, Flash drive, Notebook, Bottle, Bag, Other).
2. **Location Match ($S_{\text{Location}} = 25\text{ pts}$):**  
   Exact match on campus drop-down locations (e.g. Engineering Block B, Main Library, Unity Hall).
3. **Date Proximity ($S_{\text{Date}} = 15\text{ pts}$):**  
   Report dates occurring within $\le 3\text{ days}$ of each other.
4. **Shared Keywords ($S_{\text{Keywords}} \le 20\text{ pts}$):**  
   5 points per shared non-stopword token present in title and description (capped at 20 points).

**Decision Threshold:** Any pair scoring $\ge 60\text{ points}$ triggers an automated Smart Match banner and in-app notification.

---

## 5. Security & Anti-Fraud Verification Flow

```mermaid
sequenceDiagram
    autonumber
    actor Student as Student (Claimant)
    participant UI as FindIt Client
    participant API as API Server
    actor Admin as KNUST Security Admin

    Student->>UI: Finds lost item in Found Directory
    Student->>UI: Submits Ownership Claim (Min 20 chars secret proof)
    UI->>API: POST /claims (status: pending)
    API-->>Admin: New Claim Notification dispatched
    Admin->>UI: Opens Admin Claims Review Queue
    Note over Admin,UI: Compares item description with claimant's secret proof side-by-side
    Admin->>API: Approve Claim & provide collection notes
    API->>API: Item status -> 'claimed'; sibling claims -> 'rejected'
    API-->>Student: Claim Approved Notification + Pickup Instructions
    Student->>Admin: Visits Security Post with KNUST Student ID Card
    Admin->>API: PATCH /items/:id (status: returned)
```

---

## 6. Design System Tokens (KNUST Palette)

- **KNUST Royal Green (`--color-primary`):** `#047857`
- **KNUST Golden Sun (`--color-gold`):** `#D97706` / `#F59E0B`
- **Dark Surface (`--color-dark`):** `#0F172A`
- **Canvas Base (`--color-bg-body`):** `#F8FAFC`
- **Typography:** `Plus Jakarta Sans`, system fallbacks
- **Breakpoints:** Mobile First (360px) $\to$ Tablet (768px) $\to$ Desktop (1024px+).

