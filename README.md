# Swasthya Kavach — Intelligent Healthcare System

**Swasthya Kavach** (*Healthcare Shield*) is a production-style digital healthcare web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style accessible components**, **lucide-react**, **framer-motion**, **Recharts**, **Socket.IO**, **WebRTC**, and **MongoDB (Mongoose)**.

## Features Implemented

- **Public Website**: Shared sticky blurred Navbar & Footer across `/`, `/about`, `/services`, `/services/[slug]`, `/doctors`, `/hospitals`, `/health-tips`, `/contact`, plus `404`, `loading`, and `error` boundaries.
- **Auth & RBAC**: Patient OTP signup (`/signup`), role-isolated logins (`/login`, `/login/doctor`, `/login/hospital`, `/login/admin`), forgot/reset password, `httpOnly` JWT cookie auth, and `middleware.ts`.
- **Real-Time Socket.IO Layer (`server.ts`)**: Custom Node + Next.js + Socket.IO server sharing the same port, authenticating sockets via the `swasthya_kavach_token` cookie, joining `user:<id>`, `doctor:<id>`, and `hospital:<id>` rooms, and persisting live notifications (`Notification` model).
- **Real-Time Appointments & 5s Auto-Refresh (`useLiveQuery`)**: Double-booking prevention on `(doctorId, date, slot)`, consultation mode (`in-person` | `video` | `audio`), live accept/reject (with reason) & cancellation updates across User, Doctor, Hospital, and Admin dashboards with instant Socket.IO `mutate()` plus 5-second background auto-refresh.
- **Google Meet-Style WebRTC Teleconsultation (`/consultation/[appointmentId]`)**: Confirming or starting a teleconsultation emails the patient a direct `/consultation/[appointmentId]` Meet-style join link. Doctor and patient can join in any order (waiting room + automatic WebRTC peer handshake via Socket.IO room state `call:room-state`, `call:peer-joined`, `call:offer`, `call:answer`, `call:ice-candidate`, `call:end`), with a 1-click **Copy Link** button, in-call persisted chat (`ChatMessage`), media error handling, and post-call `Prescription` creation & patient download.
- **Patient Medical History for Doctors**: Profile medical fields (`bloodGroup`, `allergies`, `chronicConditions`), patient self-logged vitals, PDF/image medical report uploads (max 5MB), expandable prescription timeline, relationship-enforced API (`GET /api/doctor/patient-history/[patientId]`), and `AccessLog` auditing.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `JWT_SECRET`, SMTP, Admin credentials, and ICE servers.

3. **Seed Admin & Demo Data**:
   ```bash
   npm run seed:admin
   npm run seed:demo
   ```

## Run & test real-time + calls

### Package.json Script Changes
Because Next.js Route Handlers cannot hold long-lived WebSocket connections, Swasthya Kavach uses a custom server (`server.ts`) that mounts both Next.js and Socket.IO on the same HTTP server and port (`3000` by default):
- `npm run dev` -> `tsx watch server.ts` (development mode with Next HMR + live Socket.IO)
- `npm run build` -> `next build` (builds production Next.js bundle)
- `npm start` -> `tsx server.ts --prod` (runs Next.js production build + Socket.IO)
- `npm run start:socket` -> `tsx server.ts --socket-only --prod` (runs standalone Socket.IO + WebRTC signaling server for cross-origin deployments when the frontend is hosted on Vercel)

### Deployment Notes (Vercel vs. Node Hosting)
- **Full App on Render / Railway / Fly.io / VPS (Simplest)**: Set Build Command `npm install && npm run build` and Start Command `npm start`. Both Next.js and Socket.IO run on the same origin with zero CORS setup.
- **Next.js on Vercel + External Socket.IO Server**: Vercel serverless functions do not run custom Node servers (`server.ts`) or persistent WebSockets. Without `NEXT_PUBLIC_SOCKET_URL`, the client skips `/socket.io` automatically (no browser WebSocket/CORS console errors) and uses 5-second `useLiveQuery` auto-refresh. To enable live Socket.IO & WebRTC calls on Vercel, deploy this repo with `npm run start:socket` on Render/Railway, set `ALLOWED_ORIGINS=https://your-app.vercel.app` & `JWT_SECRET` on the Socket server, and set `NEXT_PUBLIC_SOCKET_URL` + `SOCKET_SERVER_URL` on Vercel.

### Browser Permissions & TURN Server Notes
- **HTTPS or `localhost` required for Camera/Mic**: Browsers block `navigator.mediaDevices.getUserMedia()` on insecure HTTP origins other than `http://localhost` / `http://127.0.0.1`. Use HTTPS in production (or `http://localhost:3000` locally).
- **STUN vs. TURN**: By default, `NEXT_PUBLIC_ICE_SERVERS` uses Google public STUN servers (`stun:stun.l.google.com:19302`). Across strict corporate NATs, symmetric firewalls, or mobile carrier networks, configure a TURN server (e.g., Metered or Twilio) in `NEXT_PUBLIC_ICE_SERVERS` inside `.env.local`:
  ```env
  NEXT_PUBLIC_ICE_SERVERS=[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:your-turn-host:3478","username":"...","credential":"..."}]
  ```
- **Testing Calls Anytime**: Set `NEXT_PUBLIC_ALLOW_ANYTIME_CALL=true` in `.env.local` to enable the "Start Video Call" / "Start Audio Call" button immediately regardless of the appointment slot time. Set it to `false` in production to enforce the `[slot - 10 min, slot + 60 min]` call window.

### 2-Browser Real-Time & Teleconsultation Test Checklist
1. Open **Browser A** (normal window) -> sign in as **Doctor** (`dr.mehta@swasthyakavach.health` / `Demo@1234` at `/login/doctor`). Confirm the sidebar shows **Live**.
2. Open **Browser B** (Incognito window) -> sign in as **Patient** (`patient.demo@swasthyakavach.health` / `Demo@1234` at `/login`).
3. **Patient History & Report Upload (Browser B)**: Go to **My Profile** -> set Blood Group/Allergies/Chronic Conditions -> Save. Go to **Medical History** -> add a Vitals note and upload a PDF/image (< 5MB).
4. **Real-Time Booking (Browser B -> Browser A)**: In **Find Doctors**, book `Dr. Aarav Mehta` choosing **Video Teleconsultation**. Verify Browser A immediately receives a toast + notification bell increment + live row in **Appointments** without manual refresh (or within 5s via `useLiveQuery` auto-refresh).
5. **Real-Time Accept & Email Meet Link (Browser A -> Browser B)**: Doctor clicks **Accept** -> Confirm Video Call. The server emails the direct `/consultation/[id]` Meet join link to the patient (or prints a console email preview if SMTP is empty), and Browser B updates live to `Confirmed` with **Join Video Call** + **Copy Link** buttons.
6. **Google Meet-Style Teleconsultation (Join in Any Order)**: Doctor clicks **Start Video Call** (emails Meet link again + opens `/consultation/[id]`) or Patient opens the emailed link / clicks **Join Video Call** / accepts the incoming call popup. Both enter `/consultation/[id]` in any order and auto-connect via WebRTC, with mute/camera toggle, in-call chat, and Doctor's collapsible **Patient History** panel.
7. **Post-Call Prescription & History**: Either user clicks **End Call** -> Doctor submits the **Write Prescription & Clinical Notes** form -> Patient checks **My Appointments** / **Medical History** and downloads the digital prescription.
