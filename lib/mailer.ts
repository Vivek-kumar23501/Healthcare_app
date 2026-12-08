import nodemailer from "nodemailer";

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendEmail(
  options: SendMailOptions
): Promise<{ sent: boolean; previewMode: boolean }> {
  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM ||
    "Swasthya Kavach <no-reply@swasthyakavach.health>";

  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `\n[Swasthya Kavach Mailer - Dev Console Preview]\nTo: ${options.to}\nSubject: ${options.subject}\n${options.text}\n`
      );
      return { sent: true, previewMode: true };
    }
    throw new Error("SMTP configuration is missing in production.");
  }

  await transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });

  return { sent: true, previewMode: false };
}

export async function sendOtpEmail(
  email: string,
  otp: string,
  purpose: "signup" | "reset"
) {
  const title =
    purpose === "signup"
      ? "Verify your Swasthya Kavach account"
      : "Reset your Swasthya Kavach password";
  const subtitle =
    purpose === "signup"
      ? "Use the 6-digit verification code below to complete your patient registration."
      : "Use the 6-digit verification code below to reset your Swasthya Kavach password.";

  return sendEmail({
    to: email,
    subject: `${otp} is your Swasthya Kavach verification code`,
    text: `${title}\n\n${subtitle}\n\nVerification Code: ${otp}\nThis code expires in 5 minutes. Do not share it with anyone.`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <div style="display:inline-block; padding: 6px 12px; border-radius: 999px; background: #f0f9ff; color: #0369a1; font-weight: 600; font-size: 12px;">Swasthya Kavach</div>
        <h2 style="color: #0f172a; margin: 16px 0 8px;">${title}</h2>
        <p style="color: #475569; font-size: 14px; line-height: 1.6;">${subtitle}</p>
        <div style="margin: 24px 0; padding: 18px; background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 12px; text-align: center;">
          <span style="font-size: 30px; font-weight: 700; letter-spacing: 8px; color: #0d9488;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 12px;">Expires in <strong>5 minutes</strong>. If you did not request this code, please ignore this email.</p>
      </div>
    `,
  });
}

export async function sendCredentialsEmail(params: {
  email: string;
  name: string;
  role: "hospital" | "doctor";
  tempPassword: string;
  loginPath: string;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const loginUrl = `${baseUrl}${params.loginPath}`;
  const roleLabel = params.role === "hospital" ? "Hospital" : "Doctor";

  return sendEmail({
    to: params.email,
    subject: `Welcome to Swasthya Kavach — Your ${roleLabel} Portal Credentials`,
    text: `Hello ${params.name},\n\nYour Swasthya Kavach ${roleLabel} account has been created.\nLogin URL: ${loginUrl}\nEmail: ${params.email}\nTemporary Password: ${params.tempPassword}\n\nYou will be required to change this password on your first login.`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <div style="display:inline-block; padding: 6px 12px; border-radius: 999px; background: #f0f9ff; color: #0369a1; font-weight: 600; font-size: 12px;">Swasthya Kavach ${roleLabel} Portal</div>
        <h2 style="color: #0f172a; margin: 16px 0 8px;">Welcome, ${params.name}</h2>
        <p style="color: #475569; font-size: 14px; line-height: 1.6;">Your ${roleLabel.toLowerCase()} account has been provisioned on Swasthya Kavach. Sign in using the temporary credentials below:</p>
        <div style="margin: 20px 0; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 14px; color: #0f172a;">
          <p style="margin: 4px 0;"><strong>Email:</strong> ${params.email}</p>
          <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <code style="background:#e0f2fe; padding:2px 6px; border-radius:4px;">${params.tempPassword}</code></p>
        </div>
        <a href="${loginUrl}" style="display:inline-block; padding: 12px 20px; background: #0ea5e9; color: #ffffff; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">Open ${roleLabel} Login</a>
        <p style="color: #64748b; font-size: 12px; margin-top: 16px;">For security, you must change your temporary password immediately upon first login.</p>
      </div>
    `,
  });
}

export async function sendContactNotificationEmail(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const adminRecipient =
    process.env.ADMIN_EMAIL ||
    process.env.SMTP_USER ||
    "support@swasthyakavach.health";

  return sendEmail({
    to: adminRecipient,
    subject: `[Swasthya Kavach Contact] ${params.subject}`,
    text: `New contact message from ${params.name} (${params.email}):\n\n${params.message}`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
        <h2 style="color: #0f172a; margin-top: 0;">New Contact Inquiry</h2>
        <p style="color:#475569; font-size:14px;"><strong>From:</strong> ${params.name} (${params.email})</p>
        <p style="color:#475569; font-size:14px;"><strong>Subject:</strong> ${params.subject}</p>
        <div style="margin-top: 16px; padding: 14px; background: #f8fafc; border-radius: 12px; color: #0f172a; font-size: 14px; white-space: pre-wrap;">${params.message}</div>
      </div>
    `,
  });
}

export async function sendConsultationInviteEmail(params: {
  to: string;
  patientName: string;
  doctorName: string;
  specialization: string;
  hospitalName: string;
  date: string;
  slot: string;
  consultationType: "video" | "audio" | "in-person";
  appointmentId: string;
  meetingLink?: string;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const portalUrl = `${baseUrl}/consultation/${params.appointmentId}`;
  const directJoinUrl = (params.meetingLink || "").trim() || portalUrl;
  const modeLabel =
    params.consultationType === "video"
      ? "Video Call"
      : params.consultationType === "audio"
        ? "Audio Call"
        : "In-Person Visit";

  const isTele =
    params.consultationType === "video" || params.consultationType === "audio";
  const isGoogleMeet = directJoinUrl.toLowerCase().includes("meet.google.com");

  return sendEmail({
    to: params.to,
    subject: `Swasthya Kavach: Your ${modeLabel} with ${params.doctorName} (${params.date} ${params.slot})`,
    text: [
      `Hello ${params.patientName},`,
      "",
      `Your ${modeLabel} appointment with ${params.doctorName} (${params.specialization}) at ${params.hospitalName} is confirmed.`,
      `Date: ${params.date}`,
      `Time Slot: ${params.slot}`,
      isTele ? `\nDirect ${isGoogleMeet ? "Google Meet" : "Meeting"} Join Link: ${directJoinUrl}` : "",
      isTele && directJoinUrl !== portalUrl ? `Swasthya Kavach Consultation Room (Prescription & Chat): ${portalUrl}` : "",
      "",
      "You and your doctor can join directly using this link.",
    ]
      .filter(Boolean)
      .join("\n"),
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <div style="display:inline-block; padding: 6px 12px; border-radius: 999px; background: #f0f9ff; color: #0369a1; font-weight: 600; font-size: 12px;">Swasthya Kavach · ${modeLabel}</div>
        <h2 style="color: #0f172a; margin: 16px 0 8px;">Your Consultation Invite is Ready</h2>
        <p style="color: #475569; font-size: 14px; line-height: 1.6;">Hello <strong>${params.patientName}</strong>, your appointment with <strong>${params.doctorName}</strong> (${params.specialization}) is confirmed.</p>
        <div style="margin: 20px 0; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 14px; color: #0f172a;">
          <p style="margin: 4px 0;"><strong>Hospital:</strong> ${params.hospitalName}</p>
          <p style="margin: 4px 0;"><strong>Date & Slot:</strong> ${params.date} · ${params.slot}</p>
          <p style="margin: 4px 0;"><strong>Consultation Mode:</strong> ${modeLabel}</p>
        </div>
        ${
          isTele
            ? `<div style="display:flex; gap:10px; flex-wrap:wrap;">
                 <a href="${directJoinUrl}" style="display:inline-block; padding: 12px 22px; background: linear-gradient(90deg, #0ea5e9, #0d9488); color: #ffffff; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">Join ${isGoogleMeet ? "Google Meet" : modeLabel} Now</a>
                 ${
                   directJoinUrl !== portalUrl
                     ? `<a href="${portalUrl}" style="display:inline-block; padding: 12px 18px; background: #f1f5f9; color: #0f172a; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">Open Patient Room & Rx</a>`
                     : ""
                 }
               </div>
               <p style="color: #64748b; font-size: 12px; margin-top: 14px;">Direct meeting link:<br/><a href="${directJoinUrl}" style="color: #0284c7;">${directJoinUrl}</a></p>`
            : `<p style="color: #475569; font-size: 13px;">Please arrive 15 minutes prior to your scheduled slot at ${params.hospitalName}.</p>`
        }
      </div>
    `,
  });
}
