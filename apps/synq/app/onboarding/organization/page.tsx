import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  ArrowLeft,
} from "lucide-react";

import { createClient } from "@repo/supabase/server";
import { getUserOrganizations } from "@repo/supabase/queries/organizations";
import { CreateOrganizationForm } from "../../../components/onboarding/create-organization-form";

export const metadata: Metadata = {
  title: "Create Organization | SynQ",
};

export default async function CreateOrganizationPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const organizations = await getUserOrganizations(
    user.id
  );

  if (organizations.length > 0) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-xl space-y-8 rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-10">

        <div className="flex items-center gap-3">
          <CalendarDays className="h-10 w-10 text-primary" />

          <span className="text-3xl font-bold text-primary">
            SynQ
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-primary" />
            <div className="h-1.5 flex-1 rounded-full bg-border" />
            <div className="h-1.5 flex-1 rounded-full bg-border" />
          </div>

          <p className="text-xs font-semibold tracking-wide text-primary">
            STEP 1 OF 3 — ORGANIZATION
          </p>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold">
            Create your organization
          </h1>

          <p className="text-sm leading-relaxed text-muted">
            Set up the school, club, or athletic
            program your team belongs to.
          </p>
        </div>

        <CreateOrganizationForm />

        <div className="space-y-4 border-t border-border pt-6">
          <p className="text-center text-xs leading-relaxed text-muted">
            Already belong to an organization?
            Contact your organization administrator
            for an invitation.
          </p>

          <Link
            href="/onboarding"
            className="flex items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to onboarding
          </Link>
        </div>

      </div>
    </main>
  );
}