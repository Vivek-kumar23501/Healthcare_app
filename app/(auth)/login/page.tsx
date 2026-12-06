import type { Metadata } from "next";
import { RoleLoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Patient Login",
};

export default function UserLoginPage() {
  return <RoleLoginForm role="user" />;
}
