import type { Metadata } from "next";
import { AuthLayout } from "../../components/auth/auth-layout";
import { ForgotPasswordForm } from "../../components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password | SynQ",
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your email address and we will send you instructions to reset your password."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}