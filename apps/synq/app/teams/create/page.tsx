import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  CalendarDays,
  Building2,
  ArrowLeft,
} from "lucide-react";

import { createClient } from "@repo/supabase/server";
import { getOrganizationContext } from "@repo/supabase/context/organization";
import { getSports } from "@repo/supabase/queries/sports";

import { CreateTeamForm } from "../../../components/teams/create-team-form";

export const metadata: Metadata = {
  title: "Create Team | SynQ",
};

export default async function CreateTeamPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const {
    organizations,
    activeOrganization,
    role,
  } = await getOrganizationContext(user.id);

  if (organizations.length === 0) {
    redirect("/onboarding");
  }

  if (!activeOrganization) {
    redirect("/organizations");
  }

  if (role !== "owner" && role !== "admin") {
    redirect("/dashboard");
  }

  const sports = await getSports();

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
            <div className="h-1.5 flex-1 rounded-full bg-primary" />
            <div className="h-1.5 flex-1 rounded-full bg-border" />
          </div>

          <p className="text-xs font-semibold tracking-wide text-primary">
            STEP 2 OF 3 — TEAM
          </p>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold">
            Create your team
          </h1>

          <p className="text-sm leading-relaxed text-muted">
            Configure your athletic team to begin
            managing athletes and schedules.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-primary bg-primary-soft p-4">
          <Building2 className="h-6 w-6 shrink-0 text-primary" />

          <div>
            <p className="text-xs text-muted">
              Organization
            </p>

            <p className="font-semibold">
              {activeOrganization.name}
            </p>
          </div>
        </div>

        <CreateTeamForm
          organizationId={activeOrganization.id}
          sports={sports}
        />

        <div className="border-t border-border pt-6">
          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
        </div>

      </div>
    </main>
  );
}