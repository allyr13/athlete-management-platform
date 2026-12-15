import type {
  Metadata,
} from "next";

import Link from "next/link";

import {
  notFound,
} from "next/navigation";

import {
  ArrowLeft,
  CalendarRange,
  GraduationCap,
  Info,
  Lock,
  UserRound,
} from "lucide-react";

import {
  formatAcademicTermDate,
  getOrganizationLocalDate,
} from "@repo/supabase/types/academic-terms";

import {
  formatRosterStatus,
  getAthleteInitials,
} from "@repo/supabase/types/athletes";

import {
  getSynQAthleteClassSchedule,
} from "../../../../lib/class-schedules";

import {
  AddAthleteClassDialog,
} from "../../../../components/class-schedules/add-athlete-class-dialog";

import {
  AthleteClassCard,
} from "../../../../components/class-schedules/athlete-class-card";

import {
  AthleteClassOverview,
} from "../../../../components/class-schedules/athlete-class-overview";

import {
  AthleteWeeklyCalendar,
} from "../../../../components/class-schedules/athlete-weekly-calendar";

import {
  AthleteClassScheduleView,
} from "../../../../components/class-schedules/athlete-class-schedule-view";


// =========================================================
// METADATA
// =========================================================

export const metadata: Metadata = {
  title: "Athlete Class Schedule | SynQ",
};


// =========================================================
// TYPES
// =========================================================

type AthleteClassSchedulePageProps = {
  params: Promise<{
    teamAthleteId: string;
  }>;
};


// =========================================================
// UUID VALIDATION
// =========================================================

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


// =========================================================
// PAGE
// =========================================================

export default async function AthleteClassSchedulePage({
  params,
}: AthleteClassSchedulePageProps) {

  const { teamAthleteId } =
    await params;

  if (!UUID_PATTERN.test(teamAthleteId)) {
    notFound();
  }

  const {
    organization,
    team,
    athlete,
    academicTerm,
    classes,
    calendarMeetings,
    summary,
    permissions,
    isCurrentRosterAthlete,
  } =
    await getSynQAthleteClassSchedule(
      teamAthleteId
    );


  // =======================================================
  // ATHLETE INFORMATION
  // =======================================================

  const initials =
    getAthleteInitials(
      athlete.firstName,
      athlete.lastName,
      athlete.preferredName
    );

  const positionLabels =
    athlete.positions
      .map(
        (position) =>
          position.abbreviation
      )
      .join(" / ");


  // =======================================================
  // ORGANIZATION LOCAL DATE
  // =======================================================

  const today =
    getOrganizationLocalDate(
      organization.timezone
    );


  // =======================================================
  // SORT COURSES
  // =======================================================

  const sortedClasses =
    [...classes].sort(
      (a, b) =>
        a.courseName.localeCompare(
          b.courseName
        ) ||

        a.id.localeCompare(b.id)
    );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main className="mx-auto w-full min-w-0 max-w-400 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      {/* BACK NAVIGATION */}

      <Link
        href={`/roster/${athlete.id}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:text-primary-hover"
      >

        <ArrowLeft className="size-4" />

        Back to athlete profile

      </Link>


      {/* PAGE HEADER */}

      <header className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            Academic scheduling
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Athlete class schedule
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage academic courses and recurring
            class commitments.
          </p>

        </div>

        {academicTerm &&
          permissions.canCreate && (

            <AddAthleteClassDialog
              key={`${team.id}:${athlete.id}:${academicTerm.id}`}
              teamId={team.id}
              teamAthleteId={athlete.id}
              athleteName={athlete.displayName}
              academicTermId={academicTerm.id}
              academicTermName={academicTerm.name}
              termStartDate={academicTerm.startDate}
              termEndDate={academicTerm.endDate}
            />

          )}

      </header>


      {/* ATHLETE INFORMATION */}

      <section
        aria-label="Athlete information"
        className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      >

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex min-w-0 items-center gap-4">

            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary text-xl font-semibold text-primary-foreground sm:size-16">

              {initials || (
                <UserRound className="size-6" />
              )}

            </div>

            <div className="min-w-0">

              <h2 className="wrap-break-word text-lg font-semibold text-foreground sm:text-xl">
                {athlete.displayName}
              </h2>

              <p className="mt-1 wrap-break-word text-sm text-muted">
                {team.name}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">

                {athlete.jerseyNumber && (

                  <span className="rounded-md bg-background px-2 py-1 font-medium text-foreground">
                    #{athlete.jerseyNumber}
                  </span>

                )}

                {positionLabels && (

                  <span className="rounded-md bg-primary-soft px-2 py-1 font-medium text-primary">
                    {positionLabels}
                  </span>

                )}

                <span className="rounded-md border border-border px-2 py-1 font-medium text-muted">

                  {formatRosterStatus(
                    athlete.rosterStatus
                  )}

                </span>

              </div>

            </div>

          </div>

          <Link
            href={`/roster/${athlete.id}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary"
          >
            View athlete profile
          </Link>

        </div>

      </section>


      {/* NO WORKING ACADEMIC TERM */}

      {!academicTerm ? (

        <section className="rounded-xl border border-border bg-surface px-5 py-12 text-center shadow-sm">

          <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <CalendarRange className="size-7" />
          </div>

          <h2 className="mt-4 text-lg font-semibold text-foreground">
            No working academic term
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            A working academic term must be selected
            before class schedules can be viewed or
            managed for this athlete.
          </p>

          <Link
            href="/academic-terms"
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >

            <CalendarRange className="size-4" />

            View academic terms

          </Link>

        </section>

      ) : (

        <>

          {/* WORKING ACADEMIC TERM */}

          <section
            aria-label="Working academic term"
            className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5"
          >

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div className="flex min-w-0 items-start gap-3">

                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <CalendarRange className="size-5" />
                </div>

                <div className="min-w-0">

                  <p className="text-xs font-medium text-muted">
                    Working academic term
                  </p>

                  <h2 className="mt-1 wrap-break-word text-base font-semibold text-foreground">
                    {academicTerm.name}
                  </h2>

                  <p className="mt-1 text-xs text-muted">

                    {formatAcademicTermDate(
                      academicTerm.startDate
                    )}

                    {" – "}

                    {formatAcademicTermDate(
                      academicTerm.endDate
                    )}

                  </p>

                </div>

              </div>

              <Link
                href="/academic-terms"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary"
              >
                View academic terms
              </Link>

            </div>

          </section>


          {/* READ-ONLY NOTICE */}

          {!permissions.canCreate &&
            !permissions.canEdit &&
            !permissions.canDelete && (

              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

                <Lock className="mt-0.5 size-4 shrink-0 text-muted" />

                <div>

                  <p className="text-sm font-semibold text-foreground">
                    Read-only class schedule
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">

                    {academicTerm.isArchived
                      ? "Classes in archived academic terms cannot be modified."

                      : "You do not have permission to modify this class schedule."}

                  </p>

                </div>

              </div>

            )}


          {/* HISTORICAL ATHLETE NOTICE */}

          {!isCurrentRosterAthlete && (

            <div className="flex items-start gap-3 rounded-xl border border-info/20 bg-info/5 p-4">

              <Info className="mt-0.5 size-4 shrink-0 text-info" />

              <div>

                <p className="text-sm font-semibold text-foreground">
                  Historical roster membership
                </p>

                <p className="mt-1 text-xs leading-relaxed text-muted">
                  This athlete is not on the current
                  roster. Existing academic courses
                  remain available, but new courses
                  cannot be added.
                </p>

              </div>

            </div>

          )}


          {/* CLASS SCHEDULE VIEW SWITCHER */}

          <AthleteClassScheduleView

            key={`${team.id}:${athlete.id}:${academicTerm.id}`}

            initialView={
              classes.length > 0
                ? "calendar"
                : "courses"
            }


            // =================================================
            // CALENDAR VIEW
            // =================================================

            calendar={

              <AthleteWeeklyCalendar
                meetings={calendarMeetings}
                academicTermName={academicTerm.name}
                termStartDate={academicTerm.startDate}
                termEndDate={academicTerm.endDate}
                today={today}
                timezone={organization.timezone}
              />

            }


            // =================================================
            // COURSES VIEW
            // =================================================

            courses={

              <div className="space-y-6">

                {/* TERM COURSE STATISTICS */}

                <AthleteClassOverview
                  summary={summary}
                />


                {/* ACADEMIC COURSES */}

                <section className="space-y-4">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>

                      <h2 className="text-lg font-semibold text-foreground">
                        Academic courses
                      </h2>

                      <p className="mt-1 text-xs text-muted">
                        Courses and recurring meeting
                        schedules for {academicTerm.name}.
                      </p>

                    </div>

                    <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">

                      {classes.length}

                      {" "}

                      {classes.length === 1
                        ? "course"
                        : "courses"}

                    </span>

                  </div>


                  {/* EMPTY COURSE STATE */}

                  {sortedClasses.length === 0 ? (

                    <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-12 text-center">

                      <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <GraduationCap className="size-7" />
                      </div>

                      <h3 className="mt-4 text-base font-semibold text-foreground">
                        No academic courses
                      </h3>

                      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">

                        {permissions.canCreate
                          ? "Add this athlete's first course to begin building their academic schedule."

                          : "No courses have been recorded for this athlete in the selected academic term."}

                      </p>

                      {permissions.canCreate && (

                        <div className="mt-5 flex justify-center">

                          <AddAthleteClassDialog
                            key={`empty:${team.id}:${athlete.id}:${academicTerm.id}`}
                            teamId={team.id}
                            teamAthleteId={athlete.id}
                            athleteName={athlete.displayName}
                            academicTermId={academicTerm.id}
                            academicTermName={academicTerm.name}
                            termStartDate={academicTerm.startDate}
                            termEndDate={academicTerm.endDate}
                          />

                        </div>

                      )}

                    </div>

                  ) : (

                    <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-2">

                      {sortedClasses.map(
                        (athleteClass) => (

                          <AthleteClassCard
                            key={`${academicTerm.id}:${athleteClass.id}`}
                            athleteClass={athleteClass}
                            teamId={team.id}
                            athleteName={athlete.displayName}
                            academicTermId={academicTerm.id}
                            academicTermName={academicTerm.name}
                            termStartDate={academicTerm.startDate}
                            termEndDate={academicTerm.endDate}
                            canEdit={permissions.canEdit}
                            canDelete={permissions.canDelete}
                          />

                        )
                      )}

                    </div>

                  )}

                </section>

              </div>

            }

          />

        </>

      )}


      {/* TIMEZONE FOOTER */}

      <footer className="border-t border-border pt-4">

        <p className="text-xs leading-relaxed text-muted">

          All class meeting times are interpreted in
          the organization&apos;s local timezone:

          {" "}

          <span className="font-medium text-foreground">
            {organization.timezone}
          </span>.

        </p>

      </footer>

    </main>
  );
}