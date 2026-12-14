import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckCircle } from "lucide-react";
import { createClient } from "@repo/supabase/server";
import { AuthLayout } from "../../components/auth/auth-layout";
import { LoginForm } from "../../components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign In | SynQ",
  description: "Sign in to your SynQ account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    reset?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to your SynQ account."
    >
      {params.reset === "success" && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-lg border border-success/20 bg-success/10 p-4 text-sm text-success"
        >
          <CheckCircle className="h-5 w-5 shrink-0" />

          <span>
            Your password has been updated.
            Please sign in using your new password.
          </span>
        </div>
      )}

      <LoginForm />
    </AuthLayout>
  );
}