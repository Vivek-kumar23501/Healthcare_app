# Swasthya Kavach — Intelligent Healthcare System

**Swasthya Kavach** (*Healthcare Shield*) is a production-style digital healthcare web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style accessible components**, **lucide-react**, **framer-motion**, **Recharts**, and **MongoDB (Mongoose)**.

## Features Implemented

- **Public Website**: Shared sticky blurred Navbar & Footer across `/`, `/about`, `/services`, `/services/[slug]`, `/doctors`, `/hospitals`, `/health-tips`, `/contact`, plus `404`, `loading`, and `error` boundaries.
- **Auth & RBAC**: Patient OTP signup (`/signup`), role-isolated logins (`/login`, `/login/doctor`, `/login/hospital`, `/login/admin`), forgot/reset password, `httpOnly` JWT cookie auth, and `middleware.ts`.
- **Auto-Sync Appointments & Notifications (5s `useLiveQuery`)**: Double-booking prevention on `(doctorId, date, slot)`, consultation mode (`in-person` | `video` | `audio`), accept/reject (with reason) & cancellation updates syncing automatically every 5 seconds across User, Doctor, Hospital, and Admin dashboards—zero WebSocket servers required (100% Vercel serverless compatible).
- **Zero-Login Video/Audio Consultations + Optional Google Meet (`/consultation/[appointmentId]`)**:
  - Confirming or starting a teleconsultation automatically generates a private **MiroTalk P2P** room link (`https://p2p.mirotalk.com/join?...`)—zero login or moderator gate required—or lets the doctor paste a **Google Meet** (`meet.google.com/new`) link created with their signed-in email.
  - The meeting join link is emailed directly to the patient via Nodemailer and pushed to their dashboard notifications.
  - Inside `/consultation/[appointmentId]`, MiroTalk embeds directly in-app alongside the doctor's collapsible **Patient History** panel, REST-persisted **Consultation Notes & Chat**, and **Prescription** creation & download.
- **Patient Medical History for Doctors**: Profile medical fields (`bloodGroup`, `allergies`, `chronicConditions`), patient self-logged vitals, PDF/image medical report uploads (max 5MB), expandable prescription timeline, relationship-enforced API (`GET /api/doctor/patient-history/[patientId]`), and `AccessLog` auditing.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `JWT_SECRET`, SMTP, and Admin credentials.

3. **Seed Admin & Demo Data**:
   ```bash
   npm run seed:admin
   npm run seed:demo
   ```

4. **Run locally or deploy to Vercel**:
   - `npm run dev` -> `next dev`
   - `npm run build` -> `next build`
   - `npm start` -> `next start`

   - **Testing Calls Anytime**: Set `NEXT_PUBLIC_ALLOW_ANYTIME_CALL=true` in `.env.local` / Vercel to enable the "Start Video Call" / "Start Audio Call" button immediately regardless of the appointment slot time. Set it to `false` in production to enforce the `[slot - 10 min, slot + 60 min]` call window.

### 2-Browser Teleconsultation Test Checklist
1. Open **Browser A** (normal window) -> sign in as **Doctor** (`dr.mehta@swasthyakavach.health` / `Demo@1234` at `/login/doctor`).
2. Open **Browser B** (Incognito window) -> sign in as **Patient** (`patient.demo@swasthyakavach.health` / `Demo@1234` at `/login`).
3. **Booking (Browser B -> Browser A)**: In **Find Doctors**, book `Dr. Aarav Mehta` choosing **Video Call**. Browser A auto-refreshes within 5 seconds.
4. **Accept & Email Link (Browser A -> Browser B)**: Doctor clicks **Accept** -> choose **Video Call** -> either leave the meeting link blank (auto-creates a private MiroTalk room) or click **Create on Google Meet** and paste your `meet.google.com/...` URL -> Confirm. The invite link is emailed to the patient and appears in Browser B within 5 seconds.
5. **Join & Prescribe**: Both open `/consultation/[id]` (or the emailed meeting link) in any order. Doctor can review **Patient History**, chat, and click **Complete & Write Rx** to issue the patient's digital prescription.
