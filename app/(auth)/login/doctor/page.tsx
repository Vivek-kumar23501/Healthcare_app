import type { Metadata } from "next";
import { RoleLoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Doctor Login",
};

export default function DoctorLoginPage() {
  return <RoleLoginForm role="doctor" />;
}
