import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { AuthLayout } from "../../../components/auth/auth-layout";

export const metadata: Metadata = {
  title: "Authentication Error | SynQ",
};

export default function AuthErrorPage() {
  return (
    <AuthLayout
      title="Unable to verify your account"
      description="We could not complete the authentication request."
    >
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/10 p-4 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

          <p>
            Your confirmation link may be invalid,
            expired, or already used.
          </p>
        </div>

        <Link
          href="/login"
          className="block w-full rounded-lg bg-primary px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-primary-hover"
        >
          Return to sign in
        </Link>

        <p className="text-center text-sm text-muted">
          If you have already confirmed your account,
          you can sign in normally.
        </p>
      </div>
    </AuthLayout>
  );
}