import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@repo/supabase/server";
import { AuthLayout } from "../../components/auth/auth-layout";
import { ResetPasswordForm } from "../../components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset Password | SynQ",
};

export default async function ResetPasswordPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/forgot-password");
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Create a new password for your SynQ account."
    >
      <ResetPasswordForm />
    </AuthLayout>
  );
}