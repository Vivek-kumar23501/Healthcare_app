import type { Metadata } from "next";
import { RoleLoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Admin Login",
};

export default function AdminLoginPage() {
  return <RoleLoginForm role="admin" />;
}
