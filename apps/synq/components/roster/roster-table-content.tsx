import Link from "next/link";

import {
  UserRound,
  ChevronRight,
} from "lucide-react";

import {
  getAthleteInitials,
  type RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  RosterStatusBadge,
} from "./roster-status-badge";

import {
  RosterEmptyState,
} from "./roster-empty-state";

type RosterTableProps = {
  athletes: RosterAthlete[];
  teamId: string;
  teamName: string;
  canCreate: boolean;
};

function formatDate(
  value: string | null
): string {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(`${value}T00:00:00Z`)
  );
}

export function RosterTableContent({
  athletes,
  teamId,
  teamName,
  canCreate,
}: RosterTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

      {/* TABLE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5">

        <div>
          <h2 className="text-lg font-semibold">
            Team athletes
          </h2>

          <p className="mt-1 text-sm text-muted">
            View athlete information, positions,
            and roster memberships.
          </p>
        </div>

        <span className="rounded-lg bg-background px-3 py-1.5 text-xs font-medium text-muted">
          {athletes.length}{" "}
          {athletes.length === 1
            ? "athlete"
            : "athletes"}
        </span>

      </div>

      {/* EMPTY STATE */}

      {athletes.length === 0 ? (
        <RosterEmptyState
          teamId={teamId}
          teamName={teamName}
          canCreate={canCreate}
        />
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left text-sm">

            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">

              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Athlete
                </th>

                <th scope="col" className="px-5 py-3 font-medium">
                  Jersey
                </th>

                <th scope="col" className="px-5 py-3 font-medium">
                  Positions
                </th>

                <th scope="col" className="px-5 py-3 font-medium">
                  Status
                </th>

                <th scope="col" className="px-5 py-3 font-medium">
                  Joined
                </th>

                <th scope="col" className="px-5 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>

            </thead>

            <tbody className="divide-y divide-border">

              {athletes.map((athlete) => {
                const initials =
                  getAthleteInitials(
                    athlete.firstName,
                    athlete.lastName,
                    athlete.preferredName
                  );

                const athleteHref =
                  `/roster/${athlete.id}`;

                return (
                  <tr
                    key={athlete.id}
                    className="transition-colors hover:bg-background/50"
                  >

                    {/* ATHLETE INFORMATION */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <Link
                          href={athleteHref}
                          aria-label={`View ${athlete.displayName}`}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary"
                        >
                          {initials || (
                            <UserRound className="h-5 w-5" />
                          )}
                        </Link>

                        <div className="min-w-0">

                          <Link
                            href={athleteHref}
                            className="font-semibold hover:text-primary hover:underline"
                          >
                            {athlete.displayName}
                          </Link>

                          {athlete.preferredName &&
                            athlete.preferredName !==
                              athlete.firstName && (
                              <p className="mt-0.5 text-xs text-muted">
                                {athlete.firstName}{" "}
                                {athlete.lastName}
                              </p>
                            )}

                          {athlete.email && (
                            <p className="mt-0.5 break-all text-xs text-muted">
                              {athlete.email}
                            </p>
                          )}

                          {!athlete.isAthleteActive && (
                            <p className="mt-1 text-xs text-danger">
                              Organization athlete
                              record inactive
                            </p>
                          )}

                        </div>

                      </div>

                    </td>

                    {/* JERSEY NUMBER */}

                    <td className="px-5 py-4">

                      {athlete.jerseyNumber !== null ? (
                        <span className="inline-flex min-w-10 items-center justify-center rounded-lg border border-border bg-background px-2 py-1.5 font-semibold tabular-nums">
                          #{athlete.jerseyNumber}
                        </span>
                      ) : (
                        <span className="text-muted">
                          —
                        </span>
                      )}

                    </td>

                    {/* POSITIONS */}

                    <td className="px-5 py-4">

                      {athlete.positions.length > 0 ? (
                        <div className="flex max-w-52 flex-wrap gap-1.5">

                          {athlete.positions.map(
                            (position) => (
                              <span
                                key={position.id}
                                title={
                                  position.isPrimary
                                    ? `${position.name} — Primary position`
                                    : position.name
                                }
                                className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold ${
                                  position.isPrimary
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-primary-soft text-primary"
                                }`}
                              >
                                {position.abbreviation}
                              </span>
                            )
                          )}

                        </div>
                      ) : (
                        <span className="text-xs text-muted">
                          Not assigned
                        </span>
                      )}

                    </td>

                    {/* ROSTER STATUS */}

                    <td className="px-5 py-4">

                      <RosterStatusBadge
                        status={athlete.rosterStatus}
                      />

                    </td>

                    {/* JOINED DATE */}

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">

                      {formatDate(athlete.joinedOn)}

                    </td>

                    {/* ATHLETE ACTIONS */}

                    <td className="px-5 py-4 text-right">

                      <Link
                        href={athleteHref}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
                      >
                        View

                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>

                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>
      )}

      {/* TABLE FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted">

        <span>
          Showing {athletes.length}{" "}
          {athletes.length === 1
            ? "athlete record"
            : "athlete records"}
        </span>

        <div className="flex items-center gap-2">

          <span className="h-2.5 w-2.5 rounded-sm bg-primary" />

          Primary position

          <span className="ml-2 h-2.5 w-2.5 rounded-sm bg-primary-soft" />

          Additional position

        </div>

      </div>

    </section>
  );
}