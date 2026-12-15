"use client";

import {
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  RotateCcw,
  Search,
  UserRound,
  Users,
} from "lucide-react";

import {
  formatRosterStatus,
  getAthleteInitials,
} from "@repo/supabase/types/athletes";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  formatClassDuration,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassScheduleSummary,
} from "@repo/supabase/types/class-schedules";


// =========================================================
// TYPES
// =========================================================

type ScheduleDirectoryAthlete =
  RosterAthlete & {
    classSummary: ClassScheduleSummary;
    hasClasses: boolean;
    isCurrentRosterAthlete: boolean;
  };

type TeamClassScheduleDirectoryProps = {
  athletes: ScheduleDirectoryAthlete[];
};

type CoverageFilter =
  | "all"
  | "entered"
  | "missing";

type RosterFilter =
  | "current"
  | "historical"
  | "all";

type SortOption =
  | "name"
  | "courses-desc"
  | "courses-asc"
  | "meetings-desc";

type PositionOption = {
  id: string;
  name: string;
  abbreviation: string;
  sortOrder: number;
};


// =========================================================
// POSITION OPTIONS
// =========================================================

function getPositionOptions(
  athletes: ScheduleDirectoryAthlete[]
): PositionOption[] {

  const positions =
    new Map<string, PositionOption>();

  for (const athlete of athletes) {

    for (const position of athlete.positions) {

      positions.set(
        position.positionId,
        {
          id: position.positionId,
          name: position.name,
          abbreviation: position.abbreviation,
          sortOrder: position.sortOrder,
        }
      );

    }

  }

  return [...positions.values()].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name)
  );
}


// =========================================================
// ATHLETE SEARCH
// =========================================================

function matchesAthleteSearch(
  athlete: ScheduleDirectoryAthlete,
  search: string
): boolean {

  const normalizedSearch =
    search.trim().toLowerCase();

  if (!normalizedSearch) {
    return true;
  }

  const searchableText = [
    athlete.displayName,
    athlete.firstName,
    athlete.lastName,
    athlete.preferredName ?? "",
    athlete.jerseyNumber ?? "",

    athlete.jerseyNumber
      ? `#${athlete.jerseyNumber}`
      : "",

    ...athlete.positions.flatMap(
      (position) => [
        position.name,
        position.abbreviation,
      ]
    ),
  ]
    .join(" ")
    .toLowerCase();

  return normalizedSearch
    .split(/\s+/)
    .every(
      (term) =>
        searchableText.includes(term)
    );
}


// =========================================================
// ATHLETE SORTING
// =========================================================

function compareAthleteNames(
  first: ScheduleDirectoryAthlete,
  second: ScheduleDirectoryAthlete
): number {

  return (
    first.lastName.localeCompare(
      second.lastName
    ) ||

    first.firstName.localeCompare(
      second.firstName
    ) ||

    first.id.localeCompare(second.id)
  );
}


function sortAthletes(
  athletes: ScheduleDirectoryAthlete[],
  sort: SortOption
): ScheduleDirectoryAthlete[] {

  return [...athletes].sort(
    (first, second) => {

      switch (sort) {

        case "courses-desc":
          return (
            second.classSummary.totalCourses -
            first.classSummary.totalCourses ||

            compareAthleteNames(
              first,
              second
            )
          );

        case "courses-asc":
          return (
            first.classSummary.totalCourses -
            second.classSummary.totalCourses ||

            compareAthleteNames(
              first,
              second
            )
          );

        case "meetings-desc":
          return (
            second.classSummary.totalMeetings -
            first.classSummary.totalMeetings ||

            compareAthleteNames(
              first,
              second
            )
          );

        default:
          return compareAthleteNames(
            first,
            second
          );

      }

    }
  );
}


// =========================================================
// ATHLETE DIRECTORY CARD
// =========================================================

function AthleteScheduleDirectoryCard({
  athlete,
}: {
  athlete: ScheduleDirectoryAthlete;
}) {

  const {
    classSummary,
    hasClasses,
    isCurrentRosterAthlete,
  } = athlete;

  const initials =
    getAthleteInitials(
      athlete.firstName,
      athlete.lastName,
      athlete.preferredName
    );

  const positions =
    athlete.positions
      .map(
        (position) =>
          position.abbreviation
      )
      .join(" / ");

  return (
    <Link
      href={`/class-schedules/${athlete.id}`}
      aria-label={`View class schedule for ${athlete.displayName}`}
      className="group block min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary"
    >

      {/* ATHLETE HEADER */}

      <div className="flex items-start gap-3">

        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">

          {initials || (
            <UserRound className="size-5" />
          )}

        </div>

        <div className="min-w-0 flex-1">

          <h3 className="wrap-break-word text-sm font-semibold text-foreground transition group-hover:text-primary">
            {athlete.displayName}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">

            {athlete.jerseyNumber && (

              <span className="rounded-md bg-background px-2 py-0.5 text-xs font-medium text-foreground">
                #{athlete.jerseyNumber}
              </span>

            )}

            {positions && (

              <span className="rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                {positions}
              </span>

            )}

            <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted">

              {formatRosterStatus(
                athlete.rosterStatus
              )}

            </span>

          </div>

        </div>

        <ChevronRight className="mt-1 size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary" />

      </div>


      {/* COURSE STATISTICS */}

      <div className="mt-4 grid grid-cols-3 gap-2 border-y border-border py-3">

        <div className="min-w-0">

          <div className="flex items-center gap-1.5">

            <GraduationCap className="size-3.5 shrink-0 text-muted" />

            <p className="text-[11px] font-medium text-muted">
              Courses
            </p>

          </div>

          <p className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">
            {classSummary.totalCourses}
          </p>

        </div>


        <div className="min-w-0">

          <div className="flex items-center gap-1.5">

            <CalendarDays className="size-3.5 shrink-0 text-muted" />

            <p className="text-[11px] font-medium text-muted">
              Meetings
            </p>

          </div>

          <p className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">
            {classSummary.totalMeetings}
          </p>

        </div>


        <div className="min-w-0">

          <div className="flex items-center gap-1.5">

            <Clock className="size-3.5 shrink-0 text-muted" />

            <p className="text-[11px] font-medium text-muted">
              Recurring time
            </p>

          </div>

          <p className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">

            {formatClassDuration(
              classSummary.totalRecurringMinutes
            )}

          </p>

        </div>

      </div>


      {/* COVERAGE STATUS */}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

        {hasClasses ? (

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">

            <CheckCircle2 className="size-3.5" />

            Courses recorded

          </span>

        ) : (

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">

            <CalendarDays className="size-3.5" />

            No courses recorded

          </span>

        )}

        {!isCurrentRosterAthlete && (

          <span className="rounded-md bg-background px-2 py-1 text-[11px] font-medium text-muted">
            Historical roster
          </span>

        )}

        {classSummary.asynchronousCourses > 0 && (

          <span className="text-[11px] text-muted">

            {classSummary.asynchronousCourses}

            {" "}asynchronous

          </span>

        )}

      </div>

    </Link>
  );
}


// =========================================================
// MAIN DIRECTORY
// =========================================================

export function TeamClassScheduleDirectory({
  athletes,
}: TeamClassScheduleDirectoryProps) {


  // =======================================================
  // FILTER STATE
  // =======================================================

  const [search, setSearch] =
    useState("");

  const [coverage, setCoverage] =
    useState<CoverageFilter>("all");

  const [roster, setRoster] =
    useState<RosterFilter>("current");

  const [positionId, setPositionId] =
    useState("all");

  const [sort, setSort] =
    useState<SortOption>("name");


  // =======================================================
  // POSITION OPTIONS
  // =======================================================

  const positionOptions = useMemo(
    () => getPositionOptions(athletes),
    [athletes]
  );


  // =======================================================
  // ROSTER COUNTS
  // =======================================================

  const currentAthleteCount =
    athletes.filter(
      (athlete) =>
        athlete.isCurrentRosterAthlete
    ).length;

  const historicalAthleteCount =
    athletes.length -
    currentAthleteCount;


  // =======================================================
  // FILTERED ATHLETES
  // =======================================================

  const filteredAthletes = useMemo(
    () => {

      const filtered = athletes.filter(
        (athlete) => {

          if (
            roster === "current" &&
            !athlete.isCurrentRosterAthlete
          ) {
            return false;
          }

          if (
            roster === "historical" &&
            athlete.isCurrentRosterAthlete
          ) {
            return false;
          }

          if (
            coverage === "entered" &&
            !athlete.hasClasses
          ) {
            return false;
          }

          if (
            coverage === "missing" &&
            athlete.hasClasses
          ) {
            return false;
          }

          if (
            positionId !== "all" &&
            !athlete.positions.some(
              (position) =>
                position.positionId ===
                positionId
            )
          ) {
            return false;
          }

          return matchesAthleteSearch(
            athlete,
            search
          );

        }
      );

      return sortAthletes(
        filtered,
        sort
      );

    },

    [
      athletes,
      search,
      coverage,
      roster,
      positionId,
      sort,
    ]
  );


  // =======================================================
  // RESET FILTERS
  // =======================================================

  const hasActiveFilters =
    search.trim() !== "" ||
    coverage !== "all" ||
    roster !== "current" ||
    positionId !== "all" ||
    sort !== "name";

  function resetFilters() {

    setSearch("");
    setCoverage("all");
    setRoster("current");
    setPositionId("all");
    setSort("name");

  }


  // =======================================================
  // SHARED INPUT STYLES
  // =======================================================

  const selectClassName =
    "h-10 w-full rounded-lg border border-border " +
    "bg-surface px-3 text-sm text-foreground " +
    "outline-none transition focus:border-primary " +
    "focus:ring-1 focus:ring-primary";


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      aria-label="Athlete class schedule directory"
      className="min-w-0 space-y-4"
    >

      {/* SECTION HEADER */}

      <header>

        <div className="flex items-center gap-2">

          <Users className="size-5 text-primary" />

          <h2 className="text-lg font-semibold text-foreground">
            Athlete class schedules
          </h2>

        </div>

        <p className="mt-1 text-sm text-muted">
          Select an athlete to view or manage
          their academic schedule.
        </p>

      </header>


      {/* FILTER PANEL */}

      <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">

        {/* SEARCH */}

        <div>

          <label
            htmlFor="class-schedule-athlete-search"
            className="mb-1.5 block text-xs font-medium text-foreground"
          >
            Search athletes
          </label>

          <div className="relative">

            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />

            <input
              id="class-schedule-athlete-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search name, jersey number, or position..."
              className="h-11 w-full rounded-lg border border-border bg-surface pl-10 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary"
            />

          </div>

        </div>


        {/* SELECT FILTERS */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          {/* COURSE COVERAGE */}

          <div>

            <label
              htmlFor="class-schedule-coverage-filter"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Course coverage
            </label>

            <select
              id="class-schedule-coverage-filter"
              value={coverage}
              onChange={(event) =>
                setCoverage(
                  event.target.value as CoverageFilter
                )
              }
              className={selectClassName}
            >

              <option value="all">
                All schedules
              </option>

              <option value="entered">
                Courses recorded
              </option>

              <option value="missing">
                No courses recorded
              </option>

            </select>

          </div>


          {/* POSITION FILTER */}

          <div>

            <label
              htmlFor="class-schedule-position-filter"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Position
            </label>

            <select
              id="class-schedule-position-filter"
              value={positionId}
              onChange={(event) =>
                setPositionId(event.target.value)
              }
              className={selectClassName}
            >

              <option value="all">
                All positions
              </option>

              {positionOptions.map(
                (position) => (

                  <option
                    key={position.id}
                    value={position.id}
                  >

                    {position.name}

                    {" "}({position.abbreviation})

                  </option>

                )
              )}

            </select>

          </div>


          {/* SORT FILTER */}

          <div>

            <label
              htmlFor="class-schedule-sort-filter"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Sort by
            </label>

            <select
              id="class-schedule-sort-filter"
              value={sort}
              onChange={(event) =>
                setSort(
                  event.target.value as SortOption
                )
              }
              className={selectClassName}
            >

              <option value="name">
                Last name (A–Z)
              </option>

              <option value="courses-desc">
                Most courses
              </option>

              <option value="courses-asc">
                Fewest courses
              </option>

              <option value="meetings-desc">
                Most meetings
              </option>

            </select>

          </div>

        </div>


        {/* ROSTER FILTER */}

        <div className="border-t border-border pt-4">

          <p className="mb-2 text-xs font-medium text-foreground">
            Roster membership
          </p>

          <div
            role="group"
            aria-label="Filter roster membership"
            className="flex flex-wrap gap-2"
          >

            {([
              {
                value: "current",
                label: "Current roster",
                count: currentAthleteCount,
              },
              {
                value: "historical",
                label: "Historical",
                count: historicalAthleteCount,
              },
              {
                value: "all",
                label: "All athletes",
                count: athletes.length,
              },
            ] as const).map(
              (option) => (

                <button
                  key={option.value}
                  type="button"
                  aria-pressed={
                    roster === option.value
                  }
                  onClick={() =>
                    setRoster(option.value)
                  }
                  className={[
                    "inline-flex min-h-9 items-center",
                    "justify-center gap-2 rounded-lg",
                    "border px-3 py-2 text-xs",
                    "font-medium transition",

                    roster === option.value
                      ? "border-primary bg-primary text-primary-foreground"

                      : "border-border bg-surface text-muted hover:border-primary hover:text-primary",
                  ].join(" ")}
                >

                  {option.label}

                  <span
                    className={[
                      "rounded-md px-1.5 py-0.5",
                      "text-[10px] tabular-nums",

                      roster === option.value
                        ? "bg-primary-foreground/15"

                        : "bg-background",
                    ].join(" ")}
                  >
                    {option.count}
                  </span>

                </button>

              )
            )}

          </div>

        </div>

      </div>


      {/* RESULTS HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <p
          aria-live="polite"
          className="text-xs text-muted"
        >

          Showing{" "}

          <span className="font-semibold text-foreground">
            {filteredAthletes.length}
          </span>

          {" "}of{" "}

          <span className="font-semibold text-foreground">
            {athletes.length}
          </span>

          {" "}athletes

        </p>

        {hasActiveFilters && (

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition hover:text-primary-hover"
          >

            <RotateCcw className="size-3.5" />

            Reset filters

          </button>

        )}

      </div>


      {/* DIRECTORY RESULTS */}

      {filteredAthletes.length === 0 ? (

        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-12 text-center">

          <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-primary-soft text-primary">

            {athletes.length === 0 ? (

              <Users className="size-7" />

            ) : (

              <Search className="size-7" />

            )}

          </div>

          <h3 className="mt-4 text-base font-semibold text-foreground">

            {athletes.length === 0
              ? "No roster athletes"
              : "No matching athletes"}

          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">

            {athletes.length === 0
              ? "Add athletes to the team roster before managing academic schedules."

              : "No athletes match the selected filters. Try adjusting your search or filter options."}

          </p>

          {athletes.length === 0 ? (

            <Link
              href="/roster"
              className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
            >
              View roster
            </Link>

          ) : hasActiveFilters ? (

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary"
            >

              <RotateCcw className="size-4" />

              Reset filters

            </button>

          ) : null}

        </div>

      ) : (

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">

          {filteredAthletes.map(
            (athlete) => (

              <AthleteScheduleDirectoryCard
                key={athlete.id}
                athlete={athlete}
              />

            )
          )}

        </div>

      )}


      {/* DIRECTORY FOOTER */}

      <p className="text-xs leading-relaxed text-muted">
        Recurring time represents the combined
        duration of configured class meeting
        patterns. Actual weekly commitments may
        vary according to course effective dates.
      </p>

    </section>
  );
}