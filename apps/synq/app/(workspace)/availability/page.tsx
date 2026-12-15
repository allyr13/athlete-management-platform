import type { Metadata } from "next";

import { getSynQPracticeGroups } from "../../../lib/practice-groups";

import Link from "next/link";

import {
  CalendarClock,
  GraduationCap,
  Info,
  ShieldCheck,
  Users,
} from "lucide-react";

import {
  getSynQAvailability,
} from "../../../lib/athlete-availability";

import {
  getSynQTeamAvailability,
} from "../../../lib/team-availability-context";

import {
  TeamAvailabilityHeatmap,
} from "../../../components/availability/team-availability-heatmap";

import {
  TeamAvailabilityDirectory,
} from "../../../components/availability/team-availability-directory";

import {
  TeamAvailabilityTabs,
} from "../../../components/availability/team-availability-tabs";


// =========================================================
// METADATA
// =========================================================

export const metadata: Metadata = {
  title: "Availability | SynQ",
  description:
    "Manage athlete availability and evaluate team scheduling commitments.",
};


// =========================================================
// SUMMARY CARD
// =========================================================

function AvailabilityStatistic({
  label,
  value,
  description,
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-border bg-surface p-5 shadow-sm">

      <p className="text-xs font-medium text-muted">
        {label}
      </p>

      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        {description}
      </p>

    </div>
  );
}


// =========================================================
// AVAILABILITY PAGE
// =========================================================

export default async function AvailabilityPage() {
  const [
    availabilityContext,
    teamAvailabilityContext,
    practiceGroupContext,
  ] = await Promise.all([
    getSynQAvailability(),
    getSynQTeamAvailability(),
    getSynQPracticeGroups(),
  ]);

  const {
    organization,
    team,
    academicTerm,
    localDate,
    athletes,
    currentRosterSummary,
    rosterSummary,
    permissions,
  } = availabilityContext;

  const {
    athletes: heatmapAthletes,
    calendarMeetings,
    enabledAvailability,
    positions,
  } = teamAvailabilityContext;

  const heatmapAthleteIds = new Set(heatmapAthletes.map((athlete) => athlete.id));
  const practiceGroups = practiceGroupContext.activeGroups.map((group) => ({
    id: group.id,
    name: group.name,
    athleteIds: [...new Set(group.athletes.map((athlete) => athlete.id))]
      .filter((id) => heatmapAthleteIds.has(id)),
  }));


  // =======================================================
  // ACADEMIC COVERAGE
  // =======================================================

  const athletesWithClasses =
    heatmapAthletes.filter(
      (athlete) => athlete.hasClasses
    ).length;

  const academicCoveragePercentage =
    heatmapAthletes.length > 0
      ? Math.round(
          (athletesWithClasses /
            heatmapAthletes.length) * 100
        )
      : 0;


  // =======================================================
  // AVAILABILITY COVERAGE
  // =======================================================

  const availabilityCoveragePercentage =
    rosterSummary.currentAthletes > 0
      ? Math.round(
          (rosterSummary.athletesWithRules /
            rosterSummary.currentAthletes) * 100
        )
      : 0;


  // =======================================================
  // DIRECTORY DATA
  // =======================================================

  const directoryAthletes = athletes.map(
    (athlete) => ({
      ...athlete,
    })
  );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main className="min-w-0 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      <div className="mx-auto max-w-[1600px] space-y-8">

        {/* ============================================= */}
        {/* PAGE HEADER */}
        {/* ============================================= */}

        <header className="flex flex-wrap items-start justify-between gap-5">

          <div className="flex min-w-0 items-start gap-4">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">

              <CalendarClock className="h-6 w-6" />

            </div>

            <div className="min-w-0">

              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Availability
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">

                Manage athlete commitments and identify
                potential team practice windows.

              </p>

            </div>

          </div>

          <Link
            href="/roster"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >

            <Users className="h-4 w-4" />

            View roster

          </Link>

        </header>


        {/* ============================================= */}
        {/* MISSING ACADEMIC TERM */}
        {/* ============================================= */}

        {!academicTerm && (

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">

            <div className="flex items-start gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">

                <GraduationCap className="h-5 w-5" />

              </div>

              <div>

                <h2 className="text-sm font-semibold text-foreground">

                  No working academic term

                </h2>

                <p className="mt-1 text-sm text-muted">

                  Select a term to include academic
                  commitments in availability calculations.

                </p>

              </div>

            </div>

            <Link
              href="/academic-terms"
              className="rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >

              Select academic term

            </Link>

          </section>

        )}


        {/* ============================================= */}
        {/* READ-ONLY ACCESS */}
        {/* ============================================= */}

        {!permissions.canManage && (

          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div>

              <p className="text-sm font-semibold text-foreground">

                Read-only availability access

              </p>

              <p className="mt-1 text-sm text-muted">

                You can review scheduling commitments
                but cannot modify availability rules.

              </p>

            </div>

          </div>

        )}


        {/* ============================================= */}
        {/* TEAM OVERVIEW */}
        {/* ============================================= */}

        <section className="space-y-4">

          <div>

            <h2 className="text-lg font-semibold tracking-tight text-foreground">

              Team overview

            </h2>

            <p className="mt-1 text-sm text-muted">

              Scheduling record coverage for the current roster.

            </p>

          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <AvailabilityStatistic
              label="Current roster"
              value={rosterSummary.currentAthletes}
              description="Athletes included in team scheduling"
            />

            <AvailabilityStatistic
              label="Athletes with rules"
              value={rosterSummary.athletesWithRules}
              description={`${rosterSummary.athletesWithoutRules} without recorded rules`}
            />

            <AvailabilityStatistic
              label="Enabled rules"
              value={currentRosterSummary.enabledRules}
              description={`${currentRosterSummary.totalRules} total availability rules`}
            />

            <AvailabilityStatistic
              label="Academic coverage"
              value={
                academicTerm
                  ? `${academicCoveragePercentage}%`
                  : "N/A"
              }
              description={
                academicTerm
                  ? `${athletesWithClasses} ${
                      athletesWithClasses === 1
                        ? "athlete"
                        : "athletes"
                    } with recorded courses`
                  : "No academic term selected"
              }
            />

          </div>


          {/* RULE COVERAGE */}

          <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-sm">

            <div className="flex items-center justify-between gap-4">

              <div>

                <h3 className="text-sm font-semibold text-foreground">

                  Availability rule coverage

                </h3>

                <p className="mt-1 text-xs text-muted">

                  Athletes with at least one recorded rule

                </p>

              </div>

              <span className="text-xl font-semibold text-primary tabular-nums">

                {availabilityCoveragePercentage}%

              </span>

            </div>

            <div
              role="progressbar"
              aria-label="Availability rule coverage"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={availabilityCoveragePercentage}
              className="h-2.5 overflow-hidden rounded-full bg-background"
            >

              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{
                  width: `${availabilityCoveragePercentage}%`,
                }}
              />

            </div>

            <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">

              <span>

                {rosterSummary.athletesWithRules} of{" "}
                {rosterSummary.currentAthletes} athletes

              </span>

              <span>

                {rosterSummary.athletesWithEnabledRules} with enabled rules

              </span>

            </div>

          </div>

        </section>


        {/* ============================================= */}
        {/* MAIN AVAILABILITY VIEWS */}
        {/* ============================================= */}

        <section className="min-w-0 space-y-4">

          <div>

            <h2 className="text-lg font-semibold tracking-tight text-foreground">

              Scheduling commitments

            </h2>

            <p className="mt-1 text-sm text-muted">

              Review team availability or manage
              individual athlete rules.

            </p>

          </div>

          <TeamAvailabilityTabs
            key={`${team.id}:${academicTerm?.id ?? "no-term"}`}
            initialView={
              heatmapAthletes.length > 0
                ? "heatmap"
                : "directory"
            }
            heatmap={

              <TeamAvailabilityHeatmap
                athletes={heatmapAthletes}
                meetings={calendarMeetings}
                availability={enabledAvailability}
                positions={positions}
                practiceGroups={practiceGroups}
                academicTerm={
                  academicTerm
                    ? {
                        name: academicTerm.name,
                        startDate: academicTerm.startDate,
                        endDate: academicTerm.endDate,
                      }
                    : null
                }
                today={localDate}
                timezone={organization.timezone}
              />

            }
            directory={

              <TeamAvailabilityDirectory
                athletes={directoryAthletes}
                today={localDate}
              />

            }
          />

        </section>


        {/* ============================================= */}
        {/* SCHEDULING INTERPRETATION */}
        {/* ============================================= */}

        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />

          <div>

            <p className="text-xs font-semibold text-foreground">

              Understanding availability

            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">

              Academic classes and unavailable rules
              are hard constraints. Preferred and avoid
              rules are soft preferences. Unblocked
              intervals indicate no recorded hard
              conflicts, not confirmed availability.

            </p>

          </div>

        </div>


        {/* ============================================= */}
        {/* PAGE FOOTER */}
        {/* ============================================= */}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-xs text-muted">

          <span>

            {organization.name} · {team.name}

          </span>

          <span>

            Timezone: {organization.timezone}

          </span>

        </footer>

      </div>

    </main>
  );
}