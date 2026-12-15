import type { Metadata } from "next";

import Link from "next/link";
import { notFound } from "next/navigation";

import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  GraduationCap,
  Info,
  LockKeyhole,
  Users,
} from "lucide-react";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import {
  getAthleteInitials,
  formatRosterStatus,
} from "@repo/supabase/types/athletes";

import {
  getSynQAthleteAvailability,
} from "../../../../lib/athlete-availability";

import {
  getSynQAthleteClassSchedule,
} from "../../../../lib/class-schedules";

import {
  AddAvailabilityDialog,
} from "../../../../components/availability/add-availability-dialog";

import {
  AthleteAvailabilityCard,
} from "../../../../components/availability/athlete-availability-card";

import {
  AthleteAvailabilityOverview,
} from "../../../../components/availability/athlete-availability-overview";

import {
  AthleteAvailabilityView,
} from "../../../../components/availability/athlete-availability-view";

import {
  AthleteCommitmentCalendar,
} from "../../../../components/availability/athlete-commitment-calendar";


// =========================================================
// PAGE METADATA
// =========================================================

export const metadata: Metadata = {
  title: "Athlete Availability | SynQ",
};


// =========================================================
// PAGE PROPS
// =========================================================

type AthleteAvailabilityPageProps = {
  params: Promise<{
    teamAthleteId: string;
  }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


// =========================================================
// MAIN PAGE
// =========================================================

export default async function AthleteAvailabilityPage({
  params,
}: AthleteAvailabilityPageProps) {
  const { teamAthleteId } = await params;

  if (!UUID_PATTERN.test(teamAthleteId)) {
    notFound();
  }


// =========================================================
// LOAD AVAILABILITY CONTEXT
// =========================================================

  const {
    organization,
    team,
    athlete,
    academicTerm,
    localDate,
    availability,
    permissions,
    isCurrentRosterAthlete,
  } = await getSynQAthleteAvailability(
    teamAthleteId
  );


// =========================================================
// LOAD ACADEMIC COMMITMENTS
// =========================================================

  const classSchedule = academicTerm
    ? await getSynQAthleteClassSchedule(
        teamAthleteId
      )
    : null;

  const calendarMeetings =
    classSchedule?.calendarMeetings ?? [];


// =========================================================
// PAGE DISPLAY VALUES
// =========================================================

  const athleteInitials = getAthleteInitials(
    athlete.firstName,
    athlete.lastName,
    athlete.preferredName
  );

  const termShortcut = academicTerm
    ? {
        name: academicTerm.name,
        startDate: academicTerm.startDate,
        endDate: academicTerm.endDate,
      }
    : null;


// =========================================================
// SORT AVAILABILITY RULES
// =========================================================

  const typeOrder = {
    unavailable: 0,
    preferred: 1,
    avoid: 2,
  };

  const sortedAvailability = [...availability].sort(
    (first, second) => {
      if (first.isActive !== second.isActive) {
        return first.isActive ? -1 : 1;
      }

      const firstExpired =
        first.effectiveEndDate < localDate;

      const secondExpired =
        second.effectiveEndDate < localDate;

      if (firstExpired !== secondExpired) {
        return firstExpired ? 1 : -1;
      }

      return (
        typeOrder[first.availabilityType] -
          typeOrder[second.availabilityType] ||

        first.effectiveStartDate.localeCompare(
          second.effectiveStartDate
        ) ||

        (first.dayOfWeek ?? 0) -
          (second.dayOfWeek ?? 0) ||

        (first.startTime ?? "").localeCompare(
          second.startTime ?? ""
        ) ||

        first.title.localeCompare(second.title) ||

        first.id.localeCompare(second.id)
      );
    }
  );

  const enabledAvailability =
    sortedAvailability.filter(
      (rule) => rule.isActive
    );

  const disabledAvailability =
    sortedAvailability.filter(
      (rule) => !rule.isActive
    );


// =========================================================
// PAGE RENDER
// =========================================================

  return (
    <div className="min-w-0 space-y-6">

      {/* BACK NAVIGATION */}

      <Link
        href={`/roster/${athlete.id}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />

        Back to athlete profile
      </Link>


      {/* PAGE HEADER */}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Athlete availability
          </h1>

          <p className="mt-1 text-sm text-muted">
            Manage academic commitments, scheduling
            constraints, and athlete preferences.
          </p>
        </div>

        {permissions.canCreate && (
          <AddAvailabilityDialog
            teamId={team.id}
            teamAthleteId={athlete.id}
            athleteName={athlete.displayName}
            today={localDate}
            academicTerm={termShortcut}
          />
        )}
      </header>


      {/* ATHLETE INFORMATION */}

      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-semibold text-primary-foreground">
              {athleteInitials}
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold text-foreground">
                {athlete.displayName}
              </h2>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>{team.name}</span>

                {athlete.jerseyNumber !== null && (
                  <>
                    <span>·</span>

                    <span>
                      #{athlete.jerseyNumber}
                    </span>
                  </>
                )}

                <span>·</span>

                <span>
                  {formatRosterStatus(
                    athlete.rosterStatus
                  )}
                </span>
              </div>

              {athlete.positions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {athlete.positions.map(
                    (position) => (
                      <span
                        key={position.id}
                        className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
                      >
                        {position.abbreviation}
                      </span>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          <Link
            href={`/class-schedules/${athlete.id}`}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <GraduationCap className="h-4 w-4" />

            Class schedules
          </Link>
        </div>
      </section>


      {/* READ-ONLY NOTICE */}

      {!permissions.canManage && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

          <div>
            <p className="text-sm font-semibold text-foreground">
              Read-only access
            </p>

            <p className="mt-1 text-sm text-muted">
              You can view this athlete&apos;s commitments,
              but you do not have permission to manage
              availability rules.
            </p>
          </div>
        </div>
      )}


      {/* HISTORICAL ROSTER NOTICE */}

      {!isCurrentRosterAthlete && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
          <Users className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>
            <p className="text-sm font-semibold text-foreground">
              Historical roster athlete
            </p>

            <p className="mt-1 text-sm text-muted">
              This athlete is not part of the current
              roster. Existing availability records
              remain accessible, but new rules cannot
              be created.
            </p>
          </div>
        </div>
      )}


      {/* ACADEMIC COVERAGE NOTICE */}

      {academicTerm &&
        classSchedule &&
        classSchedule.classes.length === 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
            <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                No academic courses recorded
              </p>

              <p className="mt-1 text-sm text-muted">
                This athlete has no recorded courses
                for the working academic term.
                Unrecorded academic commitments may
                affect actual availability.
              </p>

              <Link
                href={`/class-schedules/${athlete.id}`}
                className="mt-2 inline-flex text-sm font-medium text-primary hover:underline"
              >
                View class schedules
              </Link>
            </div>
          </div>
        )}


      {/* ============================================= */}
      {/* CALENDAR AND AVAILABILITY VIEWS */}
      {/* ============================================= */}

      <AthleteAvailabilityView
        key={`${team.id}:${athlete.id}:${academicTerm?.id ?? "no-term"}`}
        initialView="calendar"

        calendar={
          <AthleteCommitmentCalendar
            meetings={calendarMeetings}
            availability={availability}
            academicTerm={termShortcut}
            today={localDate}
            timezone={organization.timezone}
          />
        }

        rules={
          <div className="space-y-6">

            {/* WORKING ACADEMIC TERM */}

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarDays className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs text-muted">
                    Working academic term
                  </p>

                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {academicTerm?.name ??
                      "No academic term selected"}
                  </p>

                  {academicTerm ? (
                    <p className="mt-1 text-xs text-muted">
                      {formatAcademicTermDate(
                        academicTerm.startDate
                      )}

                      {" – "}

                      {formatAcademicTermDate(
                        academicTerm.endDate
                      )}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted">
                      Availability can be managed
                      without an academic term.
                    </p>
                  )}
                </div>
              </div>

              <Link
                href="/academic-terms"
                className="text-sm font-medium text-primary hover:underline"
              >
                {academicTerm
                  ? "View academic terms"
                  : "Select academic term"}
              </Link>
            </section>


            {/* AVAILABILITY OVERVIEW */}

            <AthleteAvailabilityOverview
              availability={availability}
              today={localDate}
            />


            {/* AVAILABILITY RULES */}

            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Availability rules
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    {availability.length} saved{" "}

                    {availability.length === 1
                      ? "rule"
                      : "rules"}
                  </p>
                </div>
              </div>


              {/* EMPTY STATE */}

              {availability.length === 0 && (
                <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <CalendarClock className="h-7 w-7" />
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    No availability rules
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                    No additional scheduling constraints
                    or preferences have been recorded
                    for this athlete.
                  </p>

                  {permissions.canCreate && (
                    <div className="mt-5">
                      <AddAvailabilityDialog
                        teamId={team.id}
                        teamAthleteId={athlete.id}
                        athleteName={athlete.displayName}
                        today={localDate}
                        academicTerm={termShortcut}
                      />
                    </div>
                  )}
                </div>
              )}


              {/* ENABLED RULES */}

              {enabledAvailability.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-success" />

                    <h3 className="text-sm font-semibold text-foreground">
                      Enabled rules
                    </h3>

                    <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted">
                      {enabledAvailability.length}
                    </span>
                  </div>

                  <div className="grid items-start gap-4 xl:grid-cols-2">
                    {enabledAvailability.map(
                      (rule) => (
                        <AthleteAvailabilityCard
                          key={rule.id}
                          availability={rule}
                          teamId={team.id}
                          athleteName={athlete.displayName}
                          today={localDate}
                          academicTerm={termShortcut}
                          canEdit={permissions.canEdit}
                          canToggle={
                            permissions.canDeactivate
                          }
                          canDelete={permissions.canDelete}
                        />
                      )
                    )}
                  </div>
                </div>
              )}


              {/* DISABLED RULES */}

              {disabledAvailability.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-muted" />

                    <h3 className="text-sm font-semibold text-foreground">
                      Disabled rules
                    </h3>

                    <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted">
                      {disabledAvailability.length}
                    </span>
                  </div>

                  <div className="grid items-start gap-4 xl:grid-cols-2">
                    {disabledAvailability.map(
                      (rule) => (
                        <AthleteAvailabilityCard
                          key={rule.id}
                          availability={rule}
                          teamId={team.id}
                          athleteName={athlete.displayName}
                          today={localDate}
                          academicTerm={termShortcut}
                          canEdit={permissions.canEdit}
                          canToggle={
                            permissions.canActivate
                          }
                          canDelete={permissions.canDelete}
                        />
                      )
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        }
      />


      {/* TIMEZONE INFORMATION */}

      <footer className="flex items-start gap-2 border-t border-border pt-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

        <p className="text-xs leading-relaxed text-muted">
          All commitment dates and times use the
          organization&apos;s local timezone:{" "}

          <span className="font-medium text-foreground">
            {organization.timezone}
          </span>.

          {" "}Availability rules are independent
          of academic terms.
        </p>
      </footer>
    </div>
  );
}