import type { Metadata } from "next";
import Link from "next/link";

import {
  Layers,
  CalendarClock,
  ShieldCheck,
} from "lucide-react";

import {
  getSynQPracticeGroups,
} from "../../../lib/practice-groups";

import {
  PracticeGroupOverview,
} from "../../../components/practice-groups/practice-group-overview";

import {
  PracticeGroupDirectory,
} from "../../../components/practice-groups/practice-group-directory";

import {
  AthleteMembershipDirectory,
} from "../../../components/practice-groups/athlete-membership-directory";

export const metadata: Metadata = {
  title: "Practice Groups | SynQ",
  description:
    "Manage practice groups and athlete memberships.",
};

export default async function PracticeGroupsPage() {
  const {
    organization,
    team,
    groups,
    roster,
    currentRoster,
    athletes,
    availablePositions,
    summary,
    permissions,
  } = await getSynQPracticeGroups();

  return (
    <main className="min-w-0 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1600px] space-y-8">

        {/* PAGE HEADER */}

        <header className="flex flex-wrap items-start justify-between gap-5">

          <div className="flex min-w-0 items-start gap-4">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Layers className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Practice Groups
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Organize athletes into training groups
                for practices, workouts, and team
                scheduling.
              </p>
            </div>

          </div>

          <Link
            href="/availability"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <CalendarClock className="h-4 w-4" />
            View availability
          </Link>

        </header>

        {/* READ-ONLY ACCESS */}

        {!permissions.canManage && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Read-only access
              </p>

              <p className="mt-1 text-sm text-muted">
                You can review practice groups and
                athlete memberships, but you cannot
                modify them.
              </p>
            </div>

          </div>
        )}

        {/* OVERVIEW */}

        <section className="space-y-4">

          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Group overview
            </h2>

            <p className="mt-1 text-sm text-muted">
              Review practice group activity and
              current roster coverage.
            </p>
          </div>

          <PracticeGroupOverview
            summary={summary}
          />

        </section>

        {/* PRACTICE GROUP DIRECTORY */}

        <section className="min-w-0 space-y-4">

          <PracticeGroupDirectory
            teamId={team.id}
            organizationId={organization.id}
            teamName={team.name}
            groups={groups}
            roster={roster}
            availablePositions={availablePositions}
            totalCurrentAthletes={currentRoster.length}
            canManage={permissions.canManage}
            defaultColor={team.primary_color ?? undefined}
          />

        </section>

        {/* ATHLETE MEMBERSHIPS */}

        <section className="min-w-0 space-y-4">

          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Athlete memberships
            </h2>

            <p className="mt-1 text-sm text-muted">
              Review which practice groups each
              athlete belongs to.
            </p>
          </div>

          <AthleteMembershipDirectory
            athletes={athletes}
            groups={groups}
            availablePositions={availablePositions}
          />

        </section>

        {/* FOOTER */}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-xs text-muted">

          <span>
            {organization.name} · {team.name}
          </span>

          <span>
            Practice groups apply across academic terms.
          </span>

        </footer>

      </div>
    </main>
  );
}