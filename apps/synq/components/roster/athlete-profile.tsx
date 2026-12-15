import Link from "next/link";

import {
  ArrowRight,
  UserRound,
  Users,
  BookOpen,
  Clock,
  CalendarDays,
  ShieldCheck,
  AlertTriangle,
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

import {
  AthletePositions,
} from "./athlete-positions";

// =========================================================
// TYPES
// =========================================================

type AvailablePosition = {
  id: string;
  name: string;
  abbreviation: string;
  description: string | null;
  sort_order: number;
};

type AthleteProfileProps = {
  athlete: RosterAthlete;
  teamId: string;
  teamName: string;
  canEdit: boolean;
  canEditIdentity: boolean;
  canChangeStatus: boolean;
  canManagePositions: boolean;
  availablePositions: AvailablePosition[];
};

// =========================================================
// DATE FORMATTING
// =========================================================

function formatDate(
  value: string | null
): string {
  if (!value) {
    return "Not provided";
  }

  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(new Date(value));
}

// =========================================================
// INFORMATION FIELD
// =========================================================

function InformationField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="min-w-0">

      <dt className="text-xs font-medium text-muted">
        {label}
      </dt>

      <dd className="mt-1 break-words text-sm font-medium">

        {value || "Not provided"}

      </dd>

    </div>
  );
}

// =========================================================
// FUTURE MODULES
// =========================================================

const futureModules = [
  {
    name: "Availability",
    description:
      "View available training and practice times.",
    icon: Clock,
  },
  {
    name: "Practice groups",
    description:
      "Manage athlete practice group memberships.",
    icon: Users,
  },
  {
    name: "Schedule",
    description:
      "View upcoming practices and scheduled activities.",
    icon: CalendarDays,
  },
];

// =========================================================
// ATHLETE PROFILE
// =========================================================

export function AthleteProfile({
  athlete,
  teamId,
  teamName,
  canEdit,
  canEditIdentity,
  canChangeStatus,
  canManagePositions,
  availablePositions,
}: AthleteProfileProps) {

  const initials = getAthleteInitials(
    athlete.firstName,
    athlete.lastName,
    athlete.preferredName
  );

  const isFormerAthlete = [
    "graduated",
    "transferred",
    "removed",
  ].includes(athlete.rosterStatus);

  return (
    <div className="space-y-6">

      {/* PROFILE HEADER */}

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-5">

          <div className="flex min-w-0 items-center gap-4">

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl font-semibold text-primary sm:h-20 sm:w-20 sm:text-2xl">

              {initials}

            </div>

            <div className="min-w-0">

              <h1 className="break-words text-2xl font-semibold tracking-tight">

                {athlete.displayName}

              </h1>

              <p className="mt-1 text-sm text-muted">

                {teamName}

                {athlete.jerseyNumber !== null &&
                  ` · #${athlete.jerseyNumber}`}

              </p>

              <div className="mt-2">

                <RosterStatusBadge
                  status={athlete.rosterStatus}
                />

              </div>

            </div>

          </div>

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

        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/10 p-4">

          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>

            <p className="text-sm font-semibold">
              Former roster athlete
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              This athlete is no longer part
              of the current roster. Their
              existing information and position
              assignments have been retained.
            </p>

          </div>

        </div>

      )}

      {/* READ-ONLY NOTICE */}

      {!canEdit && (

        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <div>

            <p className="text-sm font-semibold">
              Read-only access
            </p>

            <p className="mt-1 text-xs text-muted">
              You can view this athlete's
              information but cannot modify
              their roster details.
            </p>

          </div>

        </div>

      )}

      {/* INACTIVE ORGANIZATION RECORD */}

      {!athlete.isAthleteActive && (

        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/10 p-4">

          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>

            <p className="text-sm font-semibold">
              Inactive athlete record
            </p>

            <p className="mt-1 text-xs text-muted">
              This athlete's organization-level
              record is inactive.
            </p>

          </div>

        </div>

      )}

      {/* ATHLETE INFORMATION */}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* PERSONAL INFORMATION */}

        <section className="rounded-2xl border border-border bg-surface">

          <div className="flex items-center gap-3 border-b border-border p-5">

            <UserRound className="h-5 w-5 text-primary" />

            <h2 className="text-base font-semibold">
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

        </section>

        {/* TEAM INFORMATION */}

        <section className="rounded-2xl border border-border bg-surface">

          <div className="flex items-center gap-3 border-b border-border p-5">

            <Users className="h-5 w-5 text-primary" />

            <h2 className="text-base font-semibold">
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
              value={athlete.jerseyNumber}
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

            <InformationField
              label="Joined team"
              value={formatDate(
                athlete.joinedOn
              )}
            />

            {athlete.leftOn && (

              <InformationField
                label="Left team"
                value={formatDate(
                  athlete.leftOn
                )}
              />

            )}

          </dl>

        </section>

      </div>

      {/* ATHLETE POSITIONS */}

      <AthletePositions
        athlete={athlete}
        teamId={teamId}
        teamName={teamName}
        availablePositions={availablePositions}
        canManagePositions={canManagePositions}
      />

      {/* FUTURE MODULES */}

      <section className="space-y-3">

        <h2 className="text-base font-semibold">
          Athlete management
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <Link
            href={`/class-schedules/${athlete.id}`}
            className="group rounded-xl border border-border bg-surface p-4 transition hover:border-primary hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <BookOpen className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">
                  Class schedules
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Manage academic classes and recurring semester schedules.
                </p>
                <span className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-primary">
                  View class schedule
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </Link>

          {futureModules.map(
            (module) => {

              const Icon = module.icon;

              return (
                <div
                  key={module.name}
                  className="rounded-xl border border-border bg-surface p-4"
                >

                  <div className="flex items-start gap-3">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">

                      <Icon className="h-5 w-5" />

                    </div>

                    <div className="min-w-0 flex-1">

                      <h3 className="text-sm font-semibold">
                        {module.name}
                      </h3>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {module.description}
                      </p>

                      <span className="mt-3 inline-flex rounded-md bg-background px-2 py-1 text-xs font-medium text-muted">
                        Coming soon
                      </span>

                    </div>

                  </div>

                </div>
              );

            }
          )}

        </div>

      </section>

    </div>
  );
}