# Swasthya Kavach — Intelligent Healthcare System

**Swasthya Kavach** (*Healthcare Shield*) is a production-style digital healthcare web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style accessible components**, **lucide-react**, **framer-motion**, **Recharts**, and **MongoDB (Mongoose)**.

## Features Implemented

- **Public Website**: Shared sticky blurred Navbar & Footer across `/`, `/about`, `/services`, `/services/[slug]`, `/doctors`, `/hospitals`, `/health-tips`, `/contact`, plus `404`, `loading`, and `error` boundaries.
- **Auth & RBAC**: Patient OTP signup (`/signup`), role-isolated logins (`/login`, `/login/doctor`, `/login/hospital`, `/login/admin`), forgot/reset password, `httpOnly` JWT cookie auth, and `middleware.ts`.
- **Auto-Sync Appointments & Notifications (5s `useLiveQuery`)**: Double-booking prevention on `(doctorId, date, slot)`, consultation mode (`in-person` | `video` | `audio`), accept/reject (with reason) & cancellation updates syncing automatically every 5 seconds across User, Doctor, Hospital, and Admin dashboards—zero WebSocket servers required (100% Vercel serverless compatible).
- **Direct In-App Video/Audio Camera Room (`/consultation/[appointmentId]`)**:
  - Uses native browser **WebRTC (`RTCPeerConnection`)** with **1-second HTTP signaling via MongoDB (`CallSignal`)**—no WebSocket server, no Jitsi, no external login or moderator prompt!
  - Opening `/consultation/[appointmentId]` turns on both participants' camera and mic directly, connects in either join order, and includes **Mute**, **Camera On/Off**, **Reconnect**, **Copy Link**, **In-Call Chat**, Doctor's collapsible **Patient History**, and post-call **Prescription** creation & download.
- **Patient Medical History for Doctors**: Profile medical fields (`bloodGroup`, `allergies`, `chronicConditions`), patient self-logged vitals, PDF/image medical report uploads (max 5MB), expandable prescription timeline, relationship-enforced API (`GET /api/doctor/patient-history/[patientId]`), and `AccessLog` auditing.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `JWT_SECRET`, SMTP, Admin credentials, and optional `NEXT_PUBLIC_ICE_SERVERS` (for TURN on strict corporate/mobile NATs).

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
   - **HTTPS Camera Access**: Browsers require HTTPS (or `localhost`) for `navigator.mediaDevices.getUserMedia()`. Vercel provides HTTPS automatically.
