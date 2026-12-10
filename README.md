# Swasthya Kavach — Intelligent Healthcare System

**Swasthya Kavach** (*Healthcare Shield*) is a production-style digital healthcare web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style accessible components**, **lucide-react**, **framer-motion**, **Recharts**, and **MongoDB (Mongoose)**.

## Features Implemented

- **Public Website**: Shared sticky blurred Navbar & Footer across `/`, `/about`, `/services`, `/services/[slug]`, `/doctors`, `/hospitals`, `/health-tips`, `/contact`, plus `404`, `loading`, and `error` boundaries.
- **Website + Mobile App Ready (Dual Auth & PWA)**:
  - **Installable PWA / WebView App**: Includes `app/manifest.ts` (`/manifest.webmanifest`), `/icon`, `/apple-icon`, mobile `viewport` (`viewportFit: "cover"`), and WebView-safe navigation fallbacks.
  - **Mobile App REST API (`Authorization: Bearer <token>` + CORS)**: Every `/api/*` endpoint works with **either** browser `httpOnly` cookies (Website) **or** `Authorization: Bearer <token>` JWT headers returned by `POST /api/auth/login` and `POST /api/auth/signup/verify-otp` (React Native / Flutter / Capacitor / Android / iOS apps), with CORS preflight support in `middleware.ts`.
- **Auth & RBAC**: Patient OTP signup (`/signup`), role-isolated logins (`/login`, `/login/doctor`, `/login/hospital`, `/login/admin`), forgot/reset password, `httpOnly` JWT cookie + Bearer token auth, and `middleware.ts`.
- **Auto-Sync Appointments & Notifications (5s `useLiveQuery`)**: Double-booking prevention on `(doctorId, date, slot)`, consultation mode (`in-person` | `video` | `audio`), accept/reject (with reason) & cancellation updates syncing automatically every 5 seconds across User, Doctor, Hospital, and Admin dashboards—zero WebSocket servers required (100% Vercel serverless compatible).
- **Google Meet Teleconsultations**:
  - When a doctor confirms or clicks **Start Video Call** / **Start Audio Call**, Swasthya Kavach guides the doctor to create a Google Meet link directly under their registered email (`meet.google.com/new?authuser=<doctorEmail>`), saves it on the appointment, **emails the Google Meet invitation link to the patient**, notifies the patient, and opens Google Meet.
  - Patient receives the **Join Google Meet** link in their email and in **My Appointments** (synced every 5s), and can also access `/consultation/[appointmentId]` for in-app consultation chat and digital prescriptions.
- **Patient Medical History for Doctors**: Profile medical fields (`bloodGroup`, `allergies`, `chronicConditions`), patient self-logged vitals, PDF/image medical report uploads (max 5MB), expandable prescription timeline, relationship-enforced API (`GET /api/doctor/patient-history/[patientId]`), and `AccessLog` auditing.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `JWT_SECRET`, SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`), and Admin credentials.

3. **Seed Admin & Demo Data**:
   ```bash
   npm run seed:admin
   npm run seed:demo
   ```

4. **Run locally or deploy to Vercel**:
   - `npm run dev` -> `next dev`
   - `npm run build` -> `next build`
   - `npm start` -> `next start`

   - **Testing Calls Anytime**: Set `NEXT_PUBLIC_ALLOW_ANYTIME_CALL=true` in `.env.local` / Vercel to enable **Start Video Call** / **Start Audio Call** regardless of slot time.
