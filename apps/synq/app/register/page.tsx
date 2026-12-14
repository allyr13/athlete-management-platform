import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@repo/supabase/server";
import { AuthLayout } from "../../components/auth/auth-layout";
import { RegisterForm } from "../../components/auth/register-form";

export const metadata: Metadata = {
  title: "Create Account | SynQ",
  description: "Create your SynQ account.",
};

export default async function RegisterPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Get started with SynQ."
    >
      <RegisterForm />
    </AuthLayout>
  );
}