import type { Metadata } from "next";
import { RoleLoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Hospital Login",
};

export default function HospitalLoginPage() {
  return <RoleLoginForm role="hospital" />;
}
