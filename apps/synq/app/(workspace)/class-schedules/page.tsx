import type {
  Metadata,
} from "next";

import Link from "next/link";

import {
  CalendarRange,
  ChevronRight,
  Info,
  LockKeyhole,
} from "lucide-react";

import {
  formatAcademicTermDate,
  getOrganizationLocalDate,
} from "@repo/supabase/types/academic-terms";

import {
  getSynQClassSchedules,
} from "../../../lib/class-schedules";

import {
  TeamClassScheduleOverview,
} from "../../../components/class-schedules/team-class-schedule-overview";

import {
  TeamClassScheduleDirectory,
} from "../../../components/class-schedules/team-class-schedule-directory";

import {
  TeamAcademicHeatmap,
} from "../../../components/class-schedules/team-academic-heatmap";

import {
  TeamClassScheduleTabs,
} from "../../../components/class-schedules/team-class-schedule-tabs";


// =========================================================
// METADATA
// =========================================================

export const metadata: Metadata = {
  title: "Class Schedules | SynQ",
};


// =========================================================
// PAGE
// =========================================================

export default async function ClassSchedulesPage() {

  const {
    organization,
    team,
    academicTerm,
    athletes,
    currentRosterSummary,
    currentRosterCalendarMeetings,
    rosterSummary,
    permissions,
  } = await getSynQClassSchedules();


  // =======================================================
  // ORGANIZATION LOCAL DATE
  // =======================================================

  const today =
    getOrganizationLocalDate(
      organization.timezone
    );


  // =======================================================
  // CURRENT ROSTER ATHLETES
  // =======================================================

  const currentAthletes =
    athletes.filter(
      (athlete) =>
        athlete.isCurrentRosterAthlete
    );


  // =======================================================
  // DIRECTORY DATA
  // =======================================================

  const directoryAthletes =
    athletes.map(
      ({ classes: _classes, ...athlete }) =>
        athlete
    );


  // =======================================================
  // HEATMAP ATHLETES
  // =======================================================

  const heatmapAthletes =
    currentAthletes.map(
      (athlete) => ({
        id: athlete.id,

        displayName:
          athlete.displayName,

        jerseyNumber:
          athlete.jerseyNumber,

        hasClasses:
          athlete.hasClasses,

        positions:
          athlete.positions.map(
            (position) => ({
              positionId:
                position.positionId,

              name:
                position.name,

              abbreviation:
                position.abbreviation,

              sortOrder:
                position.sortOrder,
            })
          ),
      })
    );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8">

      {/* PAGE HEADER */}

      <header>

        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          Academic scheduling
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Class schedules
        </h1>

        <p className="mt-2 text-sm text-muted">
          Manage academic commitments across{" "}
          {team.name}.
        </p>

      </header>


      {/* NO WORKING ACADEMIC TERM */}

      {!academicTerm ? (

        <section className="rounded-xl border border-border bg-surface px-6 py-14 text-center shadow-sm">

          <div className="mx-auto flex size-16 items-center justify-center rounded-xl bg-primary-soft text-primary">

            <CalendarRange className="size-8" />

          </div>

          <h2 className="mt-5 text-lg font-semibold text-foreground">
            No working academic term
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            Select a working academic term before
            viewing or managing academic schedules
            for this team.
          </p>

          <Link
            href="/academic-terms"
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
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

              <div className="flex min-w-0 items-center gap-4">

                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

                  <CalendarRange className="size-7" />

                </div>

                <div className="min-w-0">

                  <p className="text-xs font-medium text-muted">
                    Working academic term
                  </p>

                  <h2 className="mt-1 wrap-break-word text-lg font-semibold text-foreground">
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
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
              >

                View academic terms

                <ChevronRight className="size-4" />

              </Link>

            </div>

          </section>


          {/* READ-ONLY NOTICE */}

          {!permissions.canEdit && (

            <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

              <LockKeyhole className="mt-0.5 size-5 shrink-0 text-muted" />

              <div>

                <p className="text-sm font-semibold text-foreground">
                  Read-only access
                </p>

                <p className="mt-1 text-xs leading-relaxed text-muted">

                  {academicTerm.isArchived

                    ? "This academic term is archived. Academic schedules cannot be modified."

                    : "You can view academic schedules, but you do not have permission to modify them."}

                </p>

              </div>

            </div>

          )}


          {/* TEAM OVERVIEW */}

          <TeamClassScheduleOverview
            summary={
              currentRosterSummary
            }
            rosterSummary={
              rosterSummary
            }
          />


          {/* TEAM CLASS SCHEDULE VIEWS */}

          <TeamClassScheduleTabs
            key={`${team.id}:${academicTerm.id}`}

            athleteDirectory={

              <TeamClassScheduleDirectory
                athletes={
                  directoryAthletes
                }
              />

            }

            academicCommitments={

              <TeamAcademicHeatmap
                athletes={
                  heatmapAthletes
                }
                meetings={
                  currentRosterCalendarMeetings
                }
                academicTermName={
                  academicTerm.name
                }
                termStartDate={
                  academicTerm.startDate
                }
                termEndDate={
                  academicTerm.endDate
                }
                today={today}
                timezone={
                  organization.timezone
                }
              />

            }
          />

        </>

      )}


      {/* PAGE FOOTER */}

      <footer className="flex items-start gap-2 border-t border-border pt-4">

        <Info className="mt-0.5 size-4 shrink-0 text-muted" />

        <p className="text-xs leading-relaxed text-muted">

          All academic meeting times are
          interpreted in the organization's
          local timezone:{" "}

          <span className="font-medium text-foreground">
            {organization.timezone}
          </span>

          .

        </p>

      </footer>

    </main>
  );
}