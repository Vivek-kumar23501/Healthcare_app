import { z } from "zod";

const passwordRule = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be at most 72 characters.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

export const signupInitSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number."),
    password: passwordRule,
    confirmPassword: z.string(),
    gender: z.enum(["Male", "Female", "Other", "Prefer not to say"]),
    dob: z.string().min(4, "Date of birth is required."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const otpVerifySchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP code."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
  role: z.enum(["user", "doctor", "hospital", "admin"]),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP code."),
    newPassword: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters.").max(200),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(2000),
});

export const registerHospitalSchema = z.object({
  name: z.string().trim().min(2, "Hospital name is required.").max(160),
  regNo: z.string().trim().min(3, "Registration number is required.").max(60),
  email: z.string().trim().email("Enter a valid hospital email.").toLowerCase(),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number."),
  address: z.string().trim().min(4, "Address is required.").max(300),
  city: z.string().trim().min(2, "City is required.").max(80),
  state: z.string().trim().min(2, "State is required.").max(80),
  pincode: z.string().trim().regex(/^[0-9A-Za-z\-\s]{4,12}$/, "Enter a valid pincode."),
  type: z.string().trim().min(2, "Hospital type is required."),
  departments: z.array(z.string().trim().min(1)).min(1, "Add at least one department."),
});

export const registerDoctorSchema = z.object({
  name: z.string().trim().min(2, "Doctor name is required.").max(120),
  email: z.string().trim().email("Enter a valid email.").toLowerCase(),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number."),
  specialization: z.string().trim().min(2, "Specialization is required.").max(100),
  qualification: z.string().trim().min(2, "Qualification is required.").max(120),
  experience: z.coerce.number().min(0, "Experience cannot be negative.").max(70),
  licenseNo: z.string().trim().min(3, "Medical license number is required.").max(60),
  fee: z.coerce.number().min(0, "Fee cannot be negative.").max(100000),
  days: z.array(z.string()).min(1, "Select at least one available day."),
  startTime: z.string().min(4, "Start time is required."),
  endTime: z.string().min(4, "End time is required."),
});

export const bookAppointmentSchema = z.object({
  doctorId: z.string().min(10, "Select a valid doctor."),
  date: z.string().min(8, "Select an appointment date."),
  slot: z.string().min(2, "Select a time slot."),
  consultationType: z.enum(["in-person", "video", "audio"]).default("in-person"),
  reason: z.string().trim().min(4, "Please describe the reason for visit.").max(500),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number."),
  gender: z.string().trim().optional(),
  dob: z.string().trim().optional(),
  bloodGroup: z.string().trim().max(20).optional(),
  allergies: z.string().trim().max(400).optional(),
  chronicConditions: z.string().trim().max(400).optional(),
});

export const vitalSchema = z.object({
  bp: z.string().trim().max(40).optional(),
  heartRate: z.string().trim().max(40).optional(),
  temp: z.string().trim().max(40).optional(),
  weight: z.string().trim().max(40).optional(),
  note: z.string().trim().min(2, "Enter a note or at least one measurement.").max(400),
});

export const prescriptionSchema = z.object({
  diagnosis: z.string().trim().min(2, "Diagnosis is required.").max(500),
  medicines: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Medicine name is required.").max(140),
        dose: z.string().trim().min(1, "Dose is required.").max(80),
        frequency: z.string().trim().min(1, "Frequency is required.").max(80),
        days: z.coerce.number().min(1).max(365),
      })
    )
    .default([]),
  advice: z.string().trim().max(1000).default(""),
  followUpDate: z.string().trim().optional(),
  markCompleted: z.boolean().optional(),
});
