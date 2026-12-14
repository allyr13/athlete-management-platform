import {
  UserRound,
  Users,
  BookOpen,
  Clock,
  MapPin,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import {
  getAthleteInitials,
  type RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  RosterStatusBadge,
} from "./roster-status-badge";

import {
  EditAthleteDialog,
} from "./edit-athlete-dialog";

import {
  ChangeRosterStatusDialog,
} from "./change-roster-status-dialog";

type AthleteProfileProps = {
  athlete: RosterAthlete;
  teamId: string;
  teamName: string;
  canEdit: boolean;
  canEditIdentity: boolean;
  canChangeStatus: boolean;
};

function formatDate(
  value: string | null
): string {
  if (!value) {
    return "Not applicable";
  }

  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(`${value}T00:00:00Z`)
  );
}

function InformationField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted">
        {label}
      </dt>

      <dd className="mt-1 break-words text-sm font-medium">
        {value || "Not provided"}
      </dd>
    </div>
  );
}

const athleteModules = [
  {
    name: "Class schedules",
    description:
      "Manage academic commitments.",
    icon: BookOpen,
  },
  {
    name: "Availability",
    description:
      "View available training times.",
    icon: Clock,
  },
  {
    name: "Practice groups",
    description:
      "Manage practice assignments.",
    icon: Users,
  },
  {
    name: "Positions",
    description:
      "Manage assigned sport positions.",
    icon: MapPin,
  },
  {
    name: "Schedule",
    description:
      "View upcoming athlete activities.",
    icon: CalendarDays,
  },
];

export function AthleteProfile({
  athlete,
  teamId,
  teamName,
  canEdit,
  canEditIdentity,
  canChangeStatus,
}: AthleteProfileProps) {
  const initials =
    getAthleteInitials(
      athlete.firstName,
      athlete.lastName,
      athlete.preferredName
    );

  const isFormerAthlete =
    athlete.rosterStatus === "graduated" ||
    athlete.rosterStatus === "transferred" ||
    athlete.rosterStatus === "removed";

  return (
    <div className="space-y-6">

      {/* PROFILE HEADER */}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">

        <div className="flex flex-wrap items-center gap-4">

          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-soft text-2xl font-bold text-primary">

            {initials || (
              <UserRound className="h-9 w-9" />
            )}

          </div>

          <div className="min-w-0 flex-1">

            <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
              {athlete.displayName}
            </h1>

            <p className="mt-1 text-sm text-muted">
              {teamName}

              {athlete.jerseyNumber !== null &&
                ` · #${athlete.jerseyNumber}`}
            </p>

            <div className="mt-3">
              <RosterStatusBadge
                status={athlete.rosterStatus}
              />
            </div>

          </div>

          {/* ATHLETE ACTIONS */}

          <div className="flex flex-wrap items-center gap-2">

            {canChangeStatus && (
              <ChangeRosterStatusDialog
                key={`status-${athlete.id}`}
                teamId={teamId}
                teamAthleteId={athlete.id}
                athleteName={athlete.displayName}
                currentStatus={athlete.rosterStatus}
              />
            )}

            {canEdit && (
              <EditAthleteDialog
                key={`edit-${athlete.id}`}
                athlete={athlete}
                teamId={teamId}
                canEditIdentity={canEditIdentity}
              />
            )}

          </div>

        </div>

      </section>

      {/* FORMER ATHLETE NOTICE */}

      {isFormerAthlete && (
        <section className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/10 p-4">

          <Users className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>
            <p className="text-sm font-semibold">
              Former roster athlete
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              This athlete is no longer part of
              the current roster. Their athlete
              information and historical records
              remain available.

              {canChangeStatus &&
                " Use Change status to return this athlete to the current roster if needed."}
            </p>
          </div>

        </section>
      )}

      {/* ACCESS NOTICE */}

      {!canEdit && (
        <section className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <div>
            <p className="text-sm font-semibold">
              Read-only athlete access
            </p>

            <p className="mt-1 text-xs text-muted">
              Your current role allows you to
              view this athlete but not modify
              their information.
            </p>
          </div>

        </section>
      )}

      {/* INACTIVE ORGANIZATION ATHLETE */}

      {!athlete.isAthleteActive && (
        <section
          role="status"
          className="rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
        >
          This athlete's organization-level
          record is inactive.
        </section>
      )}

      {/* INFORMATION CARDS */}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* PERSONAL INFORMATION */}

        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

          <div className="flex items-center gap-2 border-b border-border p-5">

            <UserRound className="h-5 w-5 text-primary" />

            <h2 className="font-semibold">
              Personal information
            </h2>

          </div>

          <dl className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">

            <InformationField
              label="First name"
              value={athlete.firstName}
            />

            <InformationField
              label="Last name"
              value={athlete.lastName}
            />

            <InformationField
              label="Preferred name"
              value={athlete.preferredName}
            />

            <InformationField
              label="Email address"
              value={athlete.email}
            />

          </dl>

          <div className="border-t border-border bg-background/50 px-5 py-3 text-xs text-muted">
            Shared across your organization's
            athlete database.
          </div>

        </section>

        {/* TEAM INFORMATION */}

        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

          <div className="flex items-center gap-2 border-b border-border p-5">

            <Users className="h-5 w-5 text-primary" />

            <h2 className="font-semibold">
              Team information
            </h2>

          </div>

          <dl className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">

            <InformationField
              label="Team"
              value={teamName}
            />

            <InformationField
              label="Jersey number"
              value={
                athlete.jerseyNumber !== null
                  ? `#${athlete.jerseyNumber}`
                  : null
              }
            />

            <div>
              <dt className="text-xs font-medium text-muted">
                Roster status
              </dt>

              <dd className="mt-1">
                <RosterStatusBadge
                  status={athlete.rosterStatus}
                />
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted">
                Positions
              </dt>

              <dd className="mt-2">

                {athlete.positions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">

                    {athlete.positions.map(
                      (position) => (
                        <span
                          key={position.id}
                          title={position.name}
                          className={`rounded-md px-2 py-1 text-xs font-semibold ${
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
                  <span className="text-sm text-muted">
                    Not assigned
                  </span>
                )}

              </dd>
            </div>

            <InformationField
              label="Joined team"
              value={formatDate(athlete.joinedOn)}
            />

            {athlete.leftOn && (
              <InformationField
                label="Left team"
                value={formatDate(athlete.leftOn)}
              />
            )}

          </dl>

          <div className="border-t border-border bg-background/50 px-5 py-3 text-xs text-muted">
            Information specific to {teamName}.
          </div>

        </section>

      </div>

      {/* FUTURE ATHLETE MODULES */}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">

        <h2 className="text-lg font-semibold">
          Athlete management
        </h2>

        <p className="mt-1 text-sm text-muted">
          Manage athlete-specific information
          and scheduling.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

          {athleteModules.map((module) => {
            const Icon = module.icon;

            return (
              <div
                key={module.name}
                aria-disabled="true"
                className="rounded-xl border border-border bg-background/50 p-4"
              >

                <Icon className="h-5 w-5 text-primary" />

                <h3 className="mt-3 text-sm font-semibold">
                  {module.name}
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {module.description}
                </p>

                <span className="mt-3 inline-block rounded-md border border-border px-2 py-1 text-xs text-muted">
                  Coming soon
                </span>

              </div>
            );
          })}

        </div>

      </section>

    </div>
  );
}