"use client";

import {
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  GraduationCap,
  Search,
  Users,
  X,
} from "lucide-react";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  formatCalendarMinute,
} from "../../lib/weekly-calendar";

import type {
  CalendarWeek,
} from "../../lib/weekly-calendar";

import type {
  TeamAvailabilityAthlete,
  TeamAvailabilityCell,
  TeamAvailabilityCommitment,
} from "../../lib/team-availability";

import {
  buildTeamAvailabilityIntervalDetails,
  filterTeamAvailabilityDetails,
  getTeamAvailabilityDetailCounts,
  sortTeamAvailabilityDetails,
} from "../../lib/team-availability-details";

import type {
  TeamAvailabilityAthleteDetail,
  TeamAvailabilityDetailFilter,
  TeamAvailabilityDetailSort,
} from "../../lib/team-availability-details";


// =========================================================
// COMPONENT PROPS
// =========================================================

type TeamAvailabilityIntervalDetailsProps = {
  athletes: TeamAvailabilityAthlete[];

  meetings: ClassCalendarMeeting[];

  availability: AthleteAvailability[];

  week: CalendarWeek;

  cell: TeamAvailabilityCell;

  onClose: () => void;
};


// =========================================================
// FILTER OPTIONS
// =========================================================

const FILTER_OPTIONS: {
  value: TeamAvailabilityDetailFilter;
  label: string;
}[] = [
  {
    value: "all",
    label: "All athletes",
  },
  {
    value: "blocked",
    label: "Blocked",
  },
  {
    value: "unblocked",
    label: "Unblocked",
  },
  {
    value: "academic",
    label: "Academic",
  },
  {
    value: "unavailable",
    label: "Unavailable",
  },
  {
    value: "preferred",
    label: "Preferred",
  },
  {
    value: "avoid",
    label: "Avoid",
  },
];


// =========================================================
// COMMITMENT CONFIGURATION
// =========================================================

const COMMITMENT_CONFIG = {
  academic: {
    label: "Academic conflict",
    icon: GraduationCap,
    style:
      "border-blue-500/20 bg-blue-500/5 text-blue-600 dark:text-blue-400",
  },

  unavailable: {
    label: "Unavailable",
    icon: Ban,
    style:
      "border-danger/20 bg-danger/5 text-danger",
  },

  preferred: {
    label: "Preferred time",
    icon: CheckCircle2,
    style:
      "border-success/20 bg-success/5 text-success",
  },

  avoid: {
    label: "Avoid time",
    icon: AlertTriangle,
    style:
      "border-warning/20 bg-warning/5 text-warning",
  },
} as const;


// =========================================================
// DATE FORMATTING
// =========================================================

function formatIntervalDate(
  date: string
): string {
  return new Intl.DateTimeFormat(
    "en-US",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(`${date}T00:00:00Z`)
  );
}


// =========================================================
// PREFERENCE SCORE FORMATTING
// =========================================================

function formatPreferenceScore(
  score: number
): string {
  const rounded =
    Math.round(score * 100) / 100;

  if (rounded > 0) {
    return `+${rounded}`;
  }

  return String(rounded);
}


// =========================================================
// ATHLETE INITIALS
// =========================================================

function getDisplayInitials(
  name: string
): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0]!
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0]!.charAt(0) +
    parts[parts.length - 1]!.charAt(0)
  ).toUpperCase();
}


// =========================================================
// SUMMARY CARD
// =========================================================

function IntervalStatistic({
  label,
  value,
  color = "text-foreground",
}: {
  label: string;
  value: string | number;
  color?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">

      <p className="text-xs font-medium text-muted">
        {label}
      </p>

      <p
        className={`
          mt-2 text-2xl font-semibold
          tabular-nums ${color}
        `}
      >
        {value}
      </p>

    </div>
  );
}


// =========================================================
// INDIVIDUAL COMMITMENT
// =========================================================

function CommitmentDetail({
  commitment,
}: {
  commitment: TeamAvailabilityCommitment;
}) {
  const config =
    COMMITMENT_CONFIG[
      commitment.category
    ];

  const Icon =
    config.icon;

  return (
    <div
      className={`
        flex items-start gap-3
        rounded-lg border p-3
        ${config.style}
      `}
    >

      <Icon className="mt-0.5 h-4 w-4 shrink-0" />

      <div className="min-w-0 flex-1">

        <div className="flex flex-wrap items-center justify-between gap-2">

          <p className="text-xs font-semibold">
            {config.label}
          </p>

          {commitment.priority !== null && (
            <span className="text-[10px] font-medium">
              Priority {commitment.priority}/5
            </span>
          )}

        </div>

        <p className="mt-1 break-words text-sm font-medium text-foreground">
          {commitment.title}
        </p>

        <p className="mt-1 text-xs text-muted">

          {commitment.isAllDay
            ? "All day"
            : `${formatCalendarMinute(
                commitment.startMinute
              )} – ${formatCalendarMinute(
                commitment.endMinute
              )}`}

        </p>

      </div>

    </div>
  );
}


// =========================================================
// INDIVIDUAL ATHLETE CARD
// =========================================================

function AthleteIntervalCard({
  detail,
}: {
  detail: TeamAvailabilityAthleteDetail;
}) {
  const {
    athlete,
    evaluation,
    commitments,
    hardConflictCount,
  } = detail;

  const isBlocked =
    evaluation.hasHardConflict;

  const score =
    evaluation.preferenceScore;

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-border bg-surface p-4">

      {/* ATHLETE HEADER */}

      <header className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">

            {athlete.jerseyNumber ??
              getDisplayInitials(
                athlete.displayName
              )}

          </div>

          <div className="min-w-0">

            <h4 className="break-words text-sm font-semibold text-foreground">

              {athlete.displayName}

            </h4>

            <div className="mt-1 flex flex-wrap items-center gap-1.5">

              {athlete.positions.length > 0
                ? athlete.positions.map(
                    (position) => (

                      <span
                        key={position.positionId}
                        className="rounded bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted"
                      >
                        {position.abbreviation}
                      </span>

                    )
                  )
                : (
                    <span className="text-xs text-muted">
                      No assigned position
                    </span>
                  )}

            </div>

          </div>

        </div>

        <span
          className={`
            inline-flex items-center gap-1.5
            rounded-full px-2.5 py-1
            text-xs font-medium
            ${
              isBlocked
                ? "bg-danger/10 text-danger"
                : "bg-success/10 text-success"
            }
          `}
        >

          {isBlocked ? (
            <Ban className="h-3.5 w-3.5" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}

          {isBlocked
            ? "Blocked"
            : "Unblocked"}

        </span>

      </header>


      {/* CONFLICT SUMMARY */}

      {isBlocked ? (

        <p className="text-xs font-medium text-danger">

          {hardConflictCount} overlapping hard{" "}

          {hardConflictCount === 1
            ? "commitment"
            : "commitments"}

        </p>

      ) : (

        <p className="text-xs font-medium text-success">

          No recorded hard conflicts during this interval

        </p>

      )}


      {/* COMMITMENTS */}

      {commitments.length > 0 && (

        <div className="space-y-2">

          {commitments.map(
            (commitment) => (

              <CommitmentDetail
                key={commitment.id}
                commitment={commitment}
              />

            )
          )}

        </div>

      )}

      {commitments.length === 0 && (

        <div className="rounded-lg border border-dashed border-border bg-background p-3">

          <p className="text-xs leading-relaxed text-muted">

            No academic commitments or availability
            rules overlap the selected interval.

          </p>

        </div>

      )}


      {/* PREFERENCE SCORE */}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background px-3 py-2">

        <span className="text-xs font-medium text-muted">

          Preference score

        </span>

        {isBlocked ? (

          <span className="text-xs text-muted">

            Not applied — hard conflict

          </span>

        ) : (

          <span
            className={`
              text-sm font-semibold tabular-nums
              ${
                score > 0
                  ? "text-success"
                  : score < 0
                    ? "text-warning"
                    : "text-muted"
              }
            `}
          >

            {formatPreferenceScore(score)}

          </span>

        )}

      </div>


      {/* PROFILE LINKS */}

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">

        <Link
          href={`/availability/${athlete.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >

          Availability

          <ArrowUpRight className="h-3 w-3" />

        </Link>

        <Link
          href={`/class-schedules/${athlete.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >

          Class schedules

          <ArrowUpRight className="h-3 w-3" />

        </Link>

        <Link
          href={`/roster/${athlete.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-primary hover:underline"
        >

          Athlete profile

          <ArrowUpRight className="h-3 w-3" />

        </Link>

      </footer>

    </article>
  );
}


// =========================================================
// MAIN INTERVAL DETAILS COMPONENT
// =========================================================

export function TeamAvailabilityIntervalDetails({
  athletes,
  meetings,
  availability,
  week,
  cell,
  onClose,
}: TeamAvailabilityIntervalDetailsProps) {

  // =======================================================
  // STATE
  // =======================================================

  const [filter, setFilter] =
    useState<TeamAvailabilityDetailFilter>(
      "all"
    );

  const [search, setSearch] =
    useState("");

  const [sort, setSort] =
    useState<TeamAvailabilityDetailSort>(
      "conflicts"
    );


  // =======================================================
  // ATHLETE DETAILS
  // =======================================================

  const details = useMemo(
    () =>
      buildTeamAvailabilityIntervalDetails(
        athletes,
        meetings,
        availability,
        week,
        cell
      ),
    [
      athletes,
      meetings,
      availability,
      week,
      cell,
    ]
  );


  // =======================================================
  // FILTER COUNTS
  // =======================================================

  const counts = useMemo(
    () =>
      getTeamAvailabilityDetailCounts(
        details
      ),
    [details]
  );


  // =======================================================
  // FILTERED AND SORTED DETAILS
  // =======================================================

  const visibleDetails = useMemo(
    () =>
      sortTeamAvailabilityDetails(
        filterTeamAvailabilityDetails(
          details,
          filter,
          search
        ),

        sort
      ),
    [
      details,
      filter,
      search,
      sort,
    ]
  );


  // =======================================================
  // RESET FILTERS
  // =======================================================

  function resetFilters(): void {
    setFilter("all");
    setSearch("");
    setSort("conflicts");
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section className="min-w-0 space-y-5 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">

      {/* HEADER */}

      <header className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex items-start gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">

            <CalendarClock className="h-5 w-5" />

          </div>

          <div>

            <p className="text-xs font-medium text-primary">

              Selected interval

            </p>

            <h3 className="mt-1 text-lg font-semibold text-foreground">

              {formatIntervalDate(
                cell.date
              )}

            </h3>

            <p className="mt-1 text-sm text-muted">

              {formatCalendarMinute(
                cell.startMinute
              )}

              {" – "}

              {formatCalendarMinute(
                cell.endMinute
              )}

            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Clear selected interval"
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted hover:text-foreground"
        >

          <X className="h-4 w-4" />

          Clear selection

        </button>

      </header>


      {/* INTERVAL STATISTICS */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">

        <IntervalStatistic
          label="Selected athletes"
          value={cell.totalAthletes}
        />

        <IntervalStatistic
          label="Unblocked athletes"
          value={cell.unblockedCount}
          color="text-success"
        />

        <IntervalStatistic
          label="Blocked athletes"
          value={cell.blockedCount}
          color="text-danger"
        />

        <IntervalStatistic
          label="Academic conflicts"
          value={cell.academicConflictCount}
        />

        <IntervalStatistic
          label="Unavailable conflicts"
          value={cell.unavailableConflictCount}
        />

        <IntervalStatistic
          label="Preference score"
          value={formatPreferenceScore(
            cell.preferenceScore
          )}
        />

      </div>


      {/* AVAILABILITY BAR */}

      <div className="space-y-2">

        <div className="flex items-center justify-between gap-3">

          <span className="text-xs font-medium text-muted">

            Without recorded hard conflicts

          </span>

          <span className="text-sm font-semibold text-foreground">

            {cell.availabilityPercentage.toFixed(1)}%

          </span>

        </div>

        <div
          role="progressbar"
          aria-label="Athletes without recorded hard conflicts"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={
            cell.availabilityPercentage
          }
          className="flex h-3 overflow-hidden rounded-full bg-background"
        >

          <div
            className="bg-success"
            style={{
              width: `${cell.availabilityPercentage}%`,
            }}
          />

          <div
            className="bg-danger"
            style={{
              width: `${
                cell.totalAthletes > 0
                  ? 100 -
                    cell.availabilityPercentage
                  : 0
              }%`,
            }}
          />

        </div>

      </div>


      {/* ATHLETE BREAKDOWN HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">

        <div className="flex items-center gap-2">

          <Users className="h-4 w-4 text-primary" />

          <h3 className="text-sm font-semibold text-foreground">

            Athlete breakdown

          </h3>

        </div>

        <span
          aria-live="polite"
          className="text-xs text-muted"
        >

          Showing {visibleDetails.length} of{" "}
          {details.length} athletes

        </span>

      </div>


      {/* SEARCH AND SORT */}

      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">

        <label className="relative">

          <span className="sr-only">

            Search athletes

          </span>

          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search athletes, positions, commitments..."
            className="w-full rounded-lg border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted"
          />

        </label>

        <label>

          <span className="sr-only">

            Sort athletes

          </span>

          <select
            value={sort}
            onChange={(event) =>
              setSort(
                event.target.value as TeamAvailabilityDetailSort
              )
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
          >

            <option value="conflicts">

              Conflicts first

            </option>

            <option value="name">

              Athlete name

            </option>

            <option value="jersey">

              Jersey number

            </option>

            <option value="preference">

              Highest preference

            </option>

          </select>

        </label>

      </div>


      {/* FILTER BUTTONS */}

      <div
        role="group"
        aria-label="Filter interval athletes"
        className="flex flex-wrap gap-2"
      >

        {FILTER_OPTIONS.map(
          (option) => {

            const isSelected =
              filter === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setFilter(
                    option.value
                  )
                }
                className={`
                  rounded-lg border px-3 py-2
                  text-xs font-medium
                  transition-colors
                  ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted hover:text-foreground"
                  }
                `}
              >

                {option.label}

                {" ("}

                {counts[option.value]}

                {")"}

              </button>
            );
          }
        )}

      </div>


      {/* ATHLETE RESULTS */}

      {visibleDetails.length > 0 ? (

        <div className="grid items-start gap-4 xl:grid-cols-2">

          {visibleDetails.map(
            (detail) => (

              <AthleteIntervalCard
                key={detail.athlete.id}
                detail={detail}
              />

            )
          )}

        </div>

      ) : (

        <div className="rounded-xl border border-dashed border-border bg-background px-6 py-10 text-center">

          <Search className="mx-auto h-7 w-7 text-muted" />

          <h4 className="mt-3 text-sm font-semibold text-foreground">

            No matching athletes

          </h4>

          <p className="mt-1 text-xs text-muted">

            Adjust your search or selected filter.

          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
          >

            Reset filters

          </button>

        </div>

      )}


      {/* INTERPRETATION */}

      <footer className="space-y-2 border-t border-border pt-4">

        <p className="text-xs leading-relaxed text-muted">

          Academic and unavailable categories may
          overlap. Each athlete is counted only once
          in the total blocked athlete count.

        </p>

        <p className="text-xs leading-relaxed text-muted">

          Preferred and avoid rules are soft scheduling
          preferences. Hard conflicts always take
          precedence over preference scores.

        </p>

        <p className="text-xs leading-relaxed text-muted">

          Unblocked athletes have no recorded hard
          conflicts during this interval. This does
          not guarantee actual availability.

        </p>

      </footer>

    </section>
  );
}