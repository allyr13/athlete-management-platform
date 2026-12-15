import {
  CalendarDays,
  GraduationCap,
  UserCheck,
  UserRound,
  Users,
  Info,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import type {
  ClassScheduleSummary,
} from "@repo/supabase/types/class-schedules";


// =========================================================
// TYPES
// =========================================================

type TeamClassScheduleOverviewProps = {
  summary: ClassScheduleSummary;

  rosterSummary: {
    totalAthletes: number;
    currentAthletes: number;
    athletesWithClasses: number;
    athletesWithoutClasses: number;
  };
};

type OverviewStatisticProps = {
  label: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  tone?: "default" | "success" | "warning";
};


// =========================================================
// STATISTIC CARD
// =========================================================

function OverviewStatistic({
  label,
  value,
  description,
  icon: Icon,
  tone = "default",
}: OverviewStatisticProps) {

  const iconStyles = {
    default: "bg-primary-soft text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
  };

  const valueStyles = {
    default: "text-foreground",
    success: "text-success",
    warning: "text-warning",
  };

  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">

      <div className="flex items-start justify-between gap-3">

        <p className="text-xs font-medium text-muted sm:text-sm">
          {label}
        </p>

        <div
          className={[
            "flex size-10 shrink-0 items-center",
            "justify-center rounded-lg",
            iconStyles[tone],
          ].join(" ")}
        >
          <Icon className="size-5" />
        </div>

      </div>

      <p
        className={[
          "mt-3 text-2xl font-semibold",
          "tabular-nums tracking-tight",
          valueStyles[tone],
        ].join(" ")}
      >
        {value}
      </p>

      <p className="mt-1 text-xs leading-relaxed text-muted">
        {description}
      </p>

    </div>
  );
}


// =========================================================
// COMPONENT
// =========================================================

export function TeamClassScheduleOverview({
  summary,
  rosterSummary,
}: TeamClassScheduleOverviewProps) {

  const {
    totalAthletes,
    currentAthletes,
    athletesWithClasses,
    athletesWithoutClasses,
  } = rosterSummary;


  // =======================================================
  // COVERAGE CALCULATIONS
  // =======================================================

  const coveragePercentage =
    currentAthletes > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (
              athletesWithClasses /
              currentAthletes
            ) * 100
          )
        )
      : 0;

  const roundedCoverage =
    Math.round(coveragePercentage);

  const historicalAthletes =
    Math.max(
      0,
      totalAthletes - currentAthletes
    );

  const allAthletesHaveCourses =
    currentAthletes > 0 &&
    athletesWithoutClasses === 0;


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      aria-label="Team class schedule overview"
      className="min-w-0 space-y-4"
    >

      {/* OVERVIEW STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <OverviewStatistic
          label="Current roster"
          value={currentAthletes}
          description="Athletes eligible for team scheduling"
          icon={Users}
        />

        <OverviewStatistic
          label="Athletes with courses"
          value={athletesWithClasses}
          description="At least one academic course recorded"
          icon={UserCheck}
          tone={
            athletesWithClasses > 0
              ? "success"
              : "default"
          }
        />

        <OverviewStatistic
          label="Academic courses"
          value={summary.totalCourses}
          description="Courses recorded for current roster athletes"
          icon={GraduationCap}
        />

        <OverviewStatistic
          label="Athletes without courses"
          value={athletesWithoutClasses}
          description="No academic courses recorded"
          icon={UserRound}
          tone={
            athletesWithoutClasses > 0
              ? "warning"
              : "default"
          }
        />

      </div>


      {/* COVERAGE CARD */}

      <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div className="min-w-0">

            <h2 className="text-base font-semibold text-foreground">
              Class schedule coverage
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              Current roster athletes with at least
              one academic course recorded.
            </p>

          </div>

          <div className="text-right">

            <p className="text-2xl font-semibold tabular-nums text-foreground">
              {currentAthletes > 0
                ? `${roundedCoverage}%`
                : "—"}
            </p>

            <p className="mt-1 text-xs text-muted">
              Roster coverage
            </p>

          </div>

        </div>


        {/* COVERAGE PROGRESS BAR */}

        <div
          role="progressbar"
          aria-label="Class schedule coverage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={roundedCoverage}
          aria-valuetext={
            `${athletesWithClasses} of ` +
            `${currentAthletes} athletes have courses`
          }
          className="mt-5 h-3 overflow-hidden rounded-full bg-background"
        >

          <div
            style={{
              width: `${coveragePercentage}%`,
            }}
            className="h-full rounded-full bg-primary transition-all duration-300"
          />

        </div>


        {/* COVERAGE DESCRIPTION */}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

          <p className="text-xs text-muted">

            <span className="font-semibold text-foreground">
              {athletesWithClasses}
            </span>

            {" "}of{" "}

            <span className="font-semibold text-foreground">
              {currentAthletes}
            </span>

            {" "}athletes have courses recorded.

          </p>

          {allAthletesHaveCourses && (

            <span className="inline-flex items-center gap-1.5 rounded-md bg-success/10 px-2 py-1 text-xs font-medium text-success">

              <UserCheck className="size-3.5" />

              All athletes represented

            </span>

          )}

        </div>


        {/* COVERAGE LIMITATION */}

        <div className="mt-4 flex items-start gap-2 rounded-lg bg-background p-3">

          <Info className="mt-0.5 size-4 shrink-0 text-muted" />

          <p className="text-xs leading-relaxed text-muted">
            Coverage indicates whether an athlete
            has at least one recorded course.
            It does not confirm that their entire
            academic schedule has been entered
            or verified.
          </p>

        </div>

      </div>


      {/* ADDITIONAL ACADEMIC STATISTICS */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

        <div className="rounded-xl border border-border bg-surface p-4">

          <div className="flex items-center gap-2">

            <CalendarDays className="size-4 text-primary" />

            <p className="text-xs font-medium text-muted">
              Recurring meetings
            </p>

          </div>

          <p className="mt-2 text-xl font-semibold tabular-nums text-foreground">
            {summary.totalMeetings}
          </p>

          <p className="mt-1 text-xs text-muted">
            Configured academic meeting patterns
          </p>

        </div>


        <div className="rounded-xl border border-border bg-surface p-4">

          <div className="flex items-center gap-2">

            <GraduationCap className="size-4 text-primary" />

            <p className="text-xs font-medium text-muted">
              Asynchronous courses
            </p>

          </div>

          <p className="mt-2 text-xl font-semibold tabular-nums text-foreground">
            {summary.asynchronousCourses}
          </p>

          <p className="mt-1 text-xs text-muted">
            Courses without fixed meeting times
          </p>

        </div>


        <div className="rounded-xl border border-border bg-surface p-4">

          <div className="flex items-center gap-2">

            <Users className="size-4 text-primary" />

            <p className="text-xs font-medium text-muted">
              Historical athletes
            </p>

          </div>

          <p className="mt-2 text-xl font-semibold tabular-nums text-foreground">
            {historicalAthletes}
          </p>

          <p className="mt-1 text-xs text-muted">
            Excluded from current roster coverage
          </p>

        </div>

      </div>

    </section>
  );
}