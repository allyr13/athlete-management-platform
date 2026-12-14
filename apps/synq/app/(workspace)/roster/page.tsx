import type { Metadata } from "next";

import {
  ShieldCheck,
} from "lucide-react";

import {
  getSynQRoster,
} from "../../../lib/roster";

import {
  RosterOverview,
} from "../../../components/roster/roster-overview";

import {
  RosterTable,
} from "../../../components/roster/roster-table";

import {
  AddAthleteDialog,
} from "../../../components/roster/add-athlete-dialog";

export const metadata: Metadata = {
  title: "Roster | SynQ",
  description:
    "Manage athletes and team roster memberships.",
};

export default async function RosterPage() {

  const {
    roster,
    summary,
    team,
    permissions,
  } = await getSynQRoster();

  return (

    <main className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8">

      {/* PAGE HEADER */}

      <section className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">

            Roster

          </h1>

          <p className="mt-2 text-sm text-muted">

            Manage athletes and team memberships
            for {team.name}.

          </p>

        </div>

        {permissions.canCreate && (

          <AddAthleteDialog
            key={`add-athlete-${team.id}`}
            teamId={team.id}
            teamName={team.name}
          />

        )}

      </section>


      {/* READ-ONLY ACCESS NOTICE */}

      {!permissions.canEdit && (

        <section className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <div>

            <p className="text-sm font-semibold">

              Read-only roster access

            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">

              Your current team role allows you
              to view athlete information but does
              not allow you to modify roster
              memberships.

            </p>

          </div>

        </section>

      )}


      {/* ROSTER STATISTICS */}

      <RosterOverview
        summary={summary}
      />


      {/* ATHLETE TABLE */}

      <RosterTable
        key={`roster-${team.id}`}
        athletes={roster}
        teamId={team.id}
        teamName={team.name}
        canCreate={permissions.canCreate}
      />


      <p className="text-xs leading-relaxed text-muted">

        Athlete information is maintained within
        your organization's shared athlete database.
        Jersey numbers, positions, and roster
        statuses are specific to this team.

      </p>

    </main>

  );
}