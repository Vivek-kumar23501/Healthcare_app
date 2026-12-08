# Swasthya Kavach — Intelligent Healthcare System

**Swasthya Kavach** (*Healthcare Shield*) is a production-style digital healthcare web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style accessible components**, **lucide-react**, **framer-motion**, **Recharts**, and **MongoDB (Mongoose)**.

This phase covers the **Public Website**, **Role-Based Authentication**, and the **4 Role Dashboards** (User, Doctor, Hospital, Admin).

## Features Implemented

- **Public Website**: Shared sticky blurred Navbar & Footer across `/`, `/about`, `/services`, `/services/[slug]`, `/doctors` (DB-backed filterable), `/hospitals` (DB-backed filterable), `/health-tips`, `/contact` (saves to `contacts` + sends email via Nodemailer), plus `404`, `loading`, and `error` boundaries.
- **Patient Sign Up with Email OTP**: `/signup` collects user details without creating an account, sends a hashed 6-digit OTP (5 min expiry, 30s resend cooldown, max 5 attempts) stored in MongoDB with a TTL index, and creates the `User` account only upon verification.
- **Role-Isolated Login Portals**: `/login/select`, `/login` (user), `/login/doctor`, `/login/hospital`, `/login/admin` with `httpOnly` JWT cookie sessions, rate limiting, and role verification.
- **Forgot & Reset Password**: `/forgot-password` -> 6-digit OTP -> `/reset-password`, plus Change Password inside every dashboard.
- **Hierarchical Provisioning**:
  - **Admin** seeded via `npm run seed:admin`.
  - **Hospitals** registered exclusively by Admin (auto-generated temporary password emailed, forced password change on first login).
  - **Doctors** registered exclusively by their affiliated Hospital (auto-generated temporary password emailed, forced password change on first login).
- **4 Role Dashboards**:
  - `/dashboard/user`: Overview, Find Doctors + Book Appointment, My Appointments, Medical History, Profile, Settings, Phase-2 placeholders.
  - `/dashboard/doctor`: Force-password-change gate, Overview, Appointments (Accept/Reject/Complete with notes), My Patients, Availability Schedule, Profile, Settings.
  - `/dashboard/hospital`: Force-password-change gate, Overview, Register Doctor, Manage Doctors (edit, activate/deactivate, reset password), Appointments overview, Hospital Profile, Settings.
  - `/dashboard/admin`: Overview + Recharts analytics, Register Hospital, Manage Hospitals (activate/deactivate/reset/delete), Manage Users, View Doctors, Contact Messages Inbox, Settings.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and set your MongoDB URI, `JWT_SECRET`, SMTP credentials, and Admin seed credentials.
   > Note: If `SMTP_USER`/`SMTP_PASS` are left empty in development, Swasthya Kavach logs OTPs and temporary credentials cleanly to your terminal console so you can test end-to-end without an SMTP server.

3. **Seed Admin & Demo Data**:
   ```bash
   npm run seed:admin
   npm run seed:demo
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Build for production**:
   ```bash
   npm run build
   npm start
   ```
