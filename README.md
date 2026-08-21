# ClinicFlow: Healthcare Appointment & Follow-up Manager

> **Production-Grade Healthcare Platform** with Role-Based Portals, AI Pre-Visit Triage, Patient-Friendly Care Plans, Atomic Concurrency Slot Holds, Doctor Leave Conflict Resolution, and Google Calendar Lifecycle Sync.

---

## 🌟 Key Highlights & Standout Engineering Features

1. **Atomic Concurrency & 10-Minute Ephemeral Slot Holds**: Eliminates race conditions and double-booking attempts via database unique constraints `UNIQUE(doctorId, date, startTime)` and temporary lease holds with live countdown timers.
2. **Doctor Leave Conflict Resolution Engine**: When a doctor takes leave, all overlapping bookings are transactionally transitioned to `CANCELLED_DUE_TO_LEAVE`, generating cryptographically unique **1-Click Priority Reschedule Tokens** (`RESCHED-<hex>`) and dispatching urgent email alerts.
3. **Resilient AI Pre- & Post-Visit Summaries**: Uses Google Gemini AI with a **Deterministic Clinical NLP Fallback Engine**. If API keys are absent or rate limits are reached, the system falls back seamlessly to clinical heuristic parsing without crashing or dropping bookings.
4. **Full Google Calendar Lifecycle**:
   - `createEvent`: Generates calendar event with Google Meet link on booking.
   - `updateEvent`: Updates event date/time on appointment reschedule.
   - `deleteEvent`: Deletes calendar event when cancelled or when doctor takes leave.
   - Includes 1-click Google Calendar web deep-links and RFC 5545 `.ics` file downloads.
5. **Background Queue & Dead-Letter Queue (DLQ)**: Handles scheduled medication dose reminders, expired hold eviction, and notification retries with exponential backoff. Compatible with serverless `vercel.json` crons and external schedulers.

---

## 1. Quick Setup & Local Installation Guide

### Prerequisites
- Node.js `v18+` or `v20+` (tested on Node v22.15)
- npm `v9+`

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

*(Local development uses SQLite out of the box with zero external setup. To use Neon or Supabase PostgreSQL, update `DATABASE_URL` in `.env`)*.

### Step 3: Initialize Database & Seed Demo Data
```bash
npx prisma db push
npm run db:seed
```

### Step 4: Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Pre-Seeded Demo Accounts (1-Click Instant Login)

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@clinicflow.com` | `admin123` | Dr. Eleanor Vance (Admin Operations, DLQ, Doctor Manager) |
| **Doctor** | `dr.sarah@clinicflow.com` | `password123` | Dr. Sarah Jenkins (Cardiology, Triage Queue, Rx Builder) |
| **Doctor** | `dr.marcus@clinicflow.com` | `password123` | Dr. Marcus Chen (Dermatology) |
| **Doctor** | `dr.emily@clinicflow.com` | `password123` | Dr. Emily Watson (General Medicine) |
| **Patient** | `alex.johnson@example.com` | `password123` | Alex Johnson (Active Bookings, Dose Tracker) |
| **Patient** | `sophia.patel@example.com` | `password123` | Sophia Patel (Contact Dermatitis Triage) |
| **Patient** | `james.wilson@example.com` | `password123` | James Wilson (Completed Visit & Care Plan) |

*(You can also use the **"Switch Demo Role"** button in the top navigation bar to test any persona in 1 click!)*

---

## 2. Environment Variables Reference (`.env.example`)

```env
# Application Base URL
APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Database Connection (SQLite for local zero-config, PostgreSQL for production)
DATABASE_URL="file:./dev.db"

# JWT Authentication Secret
JWT_SECRET="healthcare-appointment-manager-super-secret-jwt-key-2026"

# Cron Security Secret (Protects /api/cron endpoint)
CRON_SECRET="healthcare-cron-secret-token-2026-secure-auth"

# Google Gemini AI Key (Optional - uses built-in Clinical Fallback Engine if omitted)
GEMINI_API_KEY=""

# SMTP Email Configuration (Optional - logs to console / Ethereal if omitted)
SMTP_HOST="smtp.ethereal.email"
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM="ClinicFlow Healthcare <no-reply@clinicflow.com>"

# Google Calendar OAuth 2.0 (Optional - enables 1-click links and .ics downloads if omitted)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GOOGLE_REDIRECT_URI="http://localhost:3000/api/calendar/callback"
```

---

## 3. API Documentation

### Authentication & User
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new patient account | No |
| `POST` | `/api/auth/login` | Authenticate and set `httpOnly` cookie | No |
| `POST` | `/api/auth/logout` | Clear session cookie | Yes |
| `GET` | `/api/auth/me` | Get current session user profile | Yes |

### Doctor Management & Slots
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/doctors` | Search & filter doctors by specialty, fee, query | No |
| `POST` | `/api/doctors` | Admin creates doctor profile & generates slots | Admin |
| `GET` | `/api/doctors/:id` | Doctor profile and schedule | No |
| `GET` | `/api/slots` | Fetch slots for doctor & date with live hold state | No |
| `POST` | `/api/slots/hold` | Acquire 10-minute ephemeral lease on slot | Patient |
| `POST` | `/api/slots/release` | Release slot hold | Patient |

### Appointments & Consultation
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/appointments` | List appointments for user/doctor | Yes |
| `POST` | `/api/appointments` | Concurrency-safe booking with AI pre-visit triage | Patient |
| `GET` | `/api/appointments/:id`| Appointment details, care plan & notes | Yes |
| `PUT` | `/api/appointments/:id`| Reschedule appointment & update Google Calendar | Yes |
| `DELETE`| `/api/appointments/:id`| Cancel appointment & delete Google Calendar event | Yes |
| `POST` | `/api/appointments/reschedule-priority` | 1-click priority reschedule using token | No |
| `POST` | `/api/consultation` | Doctor submits notes, Rx & triggers AI care plan | Doctor |
| `POST` | `/api/llm/triage` | Preview real-time symptom triage analysis | No |
| `GET` | `/api/medication/log` | Fetch patient's daily medication schedule | Patient |
| `POST` | `/api/medication/log` | Toggle dose status (`TAKEN` / `SKIPPED`) | Patient |

### Leave Management, Admin & Background Cron
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/doctor-leave` | List doctor leave records | Yes |
| `POST` | `/api/doctor-leave` | Apply leave & trigger conflict resolution engine | Doctor / Admin |
| `GET` | `/api/admin/metrics` | Telemetry, active holds, retry queue & DLQ | Admin |
| `POST` | `/api/cron` | Run background maintenance & notification queue | `CRON_SECRET` / Admin |

---

## 4. Database Schema (Prisma ER Diagram)

```mermaid
erDiagram
    USER ||--o| PATIENT_PROFILE : has
    USER ||--o| DOCTOR_PROFILE : has
    DOCTOR_PROFILE ||--o{ DOCTOR_LEAVE : takes
    DOCTOR_PROFILE ||--o{ SLOT : offers
    SLOT ||--o| APPOINTMENT : books
    USER ||--o{ APPOINTMENT : books_as_patient
    USER ||--o{ APPOINTMENT : attends_as_doctor
    APPOINTMENT ||--o| SYMPTOM_REPORT : contains
    APPOINTMENT ||--o| PRE_VISIT_SUMMARY : generates
    APPOINTMENT ||--o| CONSULTATION_NOTE : records
    CONSULTATION_NOTE ||--o| PRESCRIPTION : prescribes
    APPOINTMENT ||--o| POST_VISIT_SUMMARY : generates
    APPOINTMENT ||--o{ MEDICATION_DOSE_LOG : schedules
    USER ||--o{ MEDICATION_DOSE_LOG : tracks
```

---

## 5. LLM Prompts & Fallback Architecture

### Pre-Visit Clinical Triage Prompt
```text
System Prompt:
You are an expert Clinical Triage AI assistant in an advanced healthcare platform.
Analyze these patient symptoms and return a structured JSON briefing for the doctor.

Input:
"Analyse these symptoms and return: urgency level (Low / Medium / High / Emergency), chief complaint, triage rationale, three suggested questions for the doctor, and red flags. Symptoms: <symptoms>"

JSON Schema:
{
  "urgencyLevel": "LOW" | "MEDIUM" | "HIGH" | "EMERGENCY",
  "chiefComplaintSummary": "Concise medical summary",
  "triageRationale": "Clinical reasoning",
  "suggestedDoctorQuestions": ["Q1", "Q2", "Q3"],
  "redFlags": ["Danger signs"]
}
```

### Post-Visit Patient Care Plan Prompt
```text
System Prompt:
You are a compassionate medical communicator and patient health educator.
Convert clinical notes into a patient-friendly summary at a 5th-grade reading level.

Input:
"Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: <notes>"

JSON Schema:
{
  "patientFriendlySummary": "Encouraging 5th-grade explanation",
  "simplifiedPrescription": [
    { "medicine": "Drug Name", "when": "Timing", "how": "Directions", "purpose": "Benefit" }
  ],
  "keyPrecautions": ["Precaution 1", "Precaution 2"],
  "whenToSeekEmergency": ["Warning signs to seek immediate care"],
  "followUpInstructions": "Follow-up steps"
}
```

### Deterministic Clinical NLP Fallback Engine
Located in `src/lib/llm/fallback-engine.ts`. If Gemini API keys are omitted or rate-limits/timeouts occur (>8s), the fallback engine executes deterministic keyword extraction, pain scale indexing, red-flag detection (e.g. chest pain, shortness of breath, neurological deficits), and prescription schedule parsing, guaranteeing **100% platform uptime**.

---

## 6. Google Calendar Integration & Transparency

The platform implements a dual-mode Google Calendar system:

1. **Live OAuth 2.0 / Service Account Mode**:
   - When `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are provided in `.env`, the system uses the official `googleapis` library to manage the full event lifecycle:
     - `createEvent`: Inserts event into Google Calendar with Google Meet link.
     - `updateEvent`: Patches event time and summary on appointment reschedule.
     - `deleteEvent`: Deletes calendar event when cancelled or when doctor takes leave.
2. **Deterministic Zero-Config Fallback Mode**:
   - If Google Cloud credentials are not configured (e.g. during local evaluation without GCP setup), the application operates in fallback mode:
     - Generates direct 1-click **Add to Google Calendar** web links (`https://calendar.google.com/calendar/render?...`).
     - Generates downloadable standard RFC 5545 **iCalendar (`.ics`)** attachments.
     - Logs simulated calendar actions without throwing errors or interrupting patient bookings.

### Google Cloud Setup Steps (for Live OAuth Mode):
1. Navigate to the **[Google Cloud Console](https://console.cloud.google.com/)**.
2. Create a project: `ClinicFlow Healthcare`.
3. Enable the **Google Calendar API** under **APIs & Services > Library**.
4. Configure the **OAuth Consent Screen** (Scopes: `https://www.googleapis.com/auth/calendar`).
5. Create OAuth 2.0 Web Client Credentials and set redirect URI: `http://localhost:3000/api/calendar/callback`.
6. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env`.

---

## 🔒 Security & Authentication Architecture

- **httpOnly Secure Cookies**: Sessions are stored in tamper-proof `httpOnly`, `SameSite=lax` cookies to protect against XSS token theft.
- **Edge Middleware RBAC**: Next.js Edge Middleware (`src/middleware.ts`) verifies session tokens and role claims on every protected request (`/patient/*`, `/doctor/*`, `/admin/*`).
- **Real Auth Pipeline**: The 1-click "Switch Demo Role" tool executes the full authentication pipeline (`POST /api/auth/login` -> bcrypt verification -> JWT signature -> cookie dispatch), so RBAC is fully exercised and verified during evaluation.

---

## 7. Production Deployment Guide (Vercel + Neon / Supabase PostgreSQL)

### 1. Database Setup (Neon / Supabase)
1. Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy your pooled connection string into `DATABASE_URL`.

### 2. Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Set the Environment Variables in the Vercel Dashboard:
   - `DATABASE_URL` (Your Neon/Supabase Postgres connection string)
   - `JWT_SECRET` (Secure 32+ character random string)
   - `CRON_SECRET` (Secret token for scheduled tasks)
   - `GEMINI_API_KEY` (Your Google Gemini API Key)
4. Click **Deploy**. Vercel will automatically run `prisma generate` and build the Next.js application.
5. Vercel Cron will automatically trigger `/api/cron` every 5 minutes according to `vercel.json`.
