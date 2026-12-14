import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  CalendarDays,
  Building2,
  Users,
  Plus,
  ArrowLeft,
} from "lucide-react";

import { createClient } from "@repo/supabase/server";
import { getTeamContext } from "@repo/supabase/context/team";

import { TeamSelector } from "../../components/teams/team-selector";
import { LogoutButton } from "../../components/auth/logout-button";

export const metadata: Metadata = {
  title: "Select Team | SynQ",
};

export default async function TeamsPage() {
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
    teams,
    activeTeam,
    canCreateTeam,
  } = await getTeamContext(user.id);

  if (organizations.length === 0) {
    redirect("/onboarding");
  }

  if (!activeOrganization) {
    redirect("/organizations");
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

        <div className="h-1 w-12 rounded-full bg-secondary" />

        <div className="space-y-2">
          <h1 className="text-3xl font-bold">
            Select your team
          </h1>

          <p className="text-sm leading-relaxed text-muted">
            Choose the athletic team you would like
            to manage.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-4">
          <Building2 className="h-6 w-6 shrink-0 text-primary" />

          <div>
            <p className="text-xs text-muted">
              Active organization
            </p>

            <p className="font-semibold">
              {activeOrganization.name}
            </p>
          </div>
        </div>

        {teams.length > 0 ? (
          <TeamSelector
            teams={teams}
            activeTeamId={activeTeam?.id ?? null}
          />
        ) : (
          <div className="space-y-3 rounded-xl border border-dashed border-border p-8 text-center">

            <Users className="mx-auto h-10 w-10 text-muted" />

            <h2 className="font-semibold">
              No teams available
            </h2>

            <p className="text-sm text-muted">
              {canCreateTeam
                ? "Create your first team to get started."
                : "Contact your organization administrator to be assigned to a team."}
            </p>
          </div>
        )}

        {canCreateTeam && (
          <Link
            href="/teams/create"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary-soft"
          >
            <Plus className="h-4 w-4" />
            Create another team
          </Link>
        )}

        <div className="space-y-5 border-t border-border pt-6">

          <Link
            href="/organizations"
            className="flex items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Switch organization
          </Link>

          <LogoutButton />

        </div>

      </div>
    </main>
  );
}