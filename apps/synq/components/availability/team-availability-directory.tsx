"use client";

import {
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  GraduationCap,
  Search,
  Users,
} from "lucide-react";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";


// =========================================================
// TYPES
// =========================================================

export type AvailabilityDirectoryAthlete =
  RosterAthlete & {
    availability: AthleteAvailability[];
    isCurrentRosterAthlete: boolean;
  };

type TeamAvailabilityDirectoryProps = {
  athletes: AvailabilityDirectoryAthlete[];
  today: string;
};

type CoverageFilter =
  | "all"
  | "with_rules"
  | "without_rules"
  | "enabled";

type RosterFilter =
  | "current"
  | "historical"
  | "all";

type SortOption =
  | "name"
  | "jersey"
  | "rules";


// =========================================================
// HELPERS
// =========================================================

function getInitials(
  name: string
): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase()
    )
    .join("");
}

function getRuleCounts(
  availability: AthleteAvailability[],
  today: string
) {
  const enabled = availability.filter(
    (rule) => rule.isActive
  );

  const effective = enabled.filter(
    (rule) =>
      rule.effectiveStartDate <= today &&
      rule.effectiveEndDate >= today
  );

  return {
    total: availability.length,

    enabled: enabled.length,

    disabled:
      availability.length - enabled.length,

    effective: effective.length,

    unavailable: enabled.filter(
      (rule) =>
        rule.availabilityType === "unavailable"
    ).length,

    preferred: enabled.filter(
      (rule) =>
        rule.availabilityType === "preferred"
    ).length,

    avoid: enabled.filter(
      (rule) =>
        rule.availabilityType === "avoid"
    ).length,
  };
}


// =========================================================
// ATHLETE CARD
// =========================================================

function AvailabilityDirectoryCard({
  athlete,
  today,
}: {
  athlete: AvailabilityDirectoryAthlete;
  today: string;
}) {
  const counts = getRuleCounts(
    athlete.availability,
    today
  );

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm">

      <header className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">

            {athlete.jerseyNumber ??
              getInitials(athlete.displayName)}

          </div>

          <div className="min-w-0">

            <h3 className="break-words text-sm font-semibold text-foreground">
              {athlete.displayName}
            </h3>

            <div className="mt-1 flex flex-wrap gap-1">

              {athlete.positions.length > 0
                ? athlete.positions.map(
                    (position) => (
                      <span
                        key={position.positionId}
                        className="rounded bg-background px-2 py-0.5 text-[10px] font-medium text-muted"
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
            rounded-full px-2.5 py-1
            text-[10px] font-medium
            ${
              athlete.isCurrentRosterAthlete
                ? "bg-success/10 text-success"
                : "bg-background text-muted"
            }
          `}
        >
          {athlete.isCurrentRosterAthlete
            ? "Current roster"
            : "Historical"}
        </span>

      </header>

      <div className="grid grid-cols-3 gap-2">

        <div className="rounded-lg bg-background p-3">
          <p className="text-[10px] text-muted">
            Total rules
          </p>

          <p className="mt-1 text-lg font-semibold text-foreground">
            {counts.total}
          </p>
        </div>

        <div className="rounded-lg bg-background p-3">
          <p className="text-[10px] text-muted">
            Enabled
          </p>

          <p className="mt-1 text-lg font-semibold text-success">
            {counts.enabled}
          </p>
        </div>

        <div className="rounded-lg bg-background p-3">
          <p className="text-[10px] text-muted">
            Disabled
          </p>

          <p className="mt-1 text-lg font-semibold text-muted">
            {counts.disabled}
          </p>
        </div>

      </div>

      <div className="flex flex-wrap gap-2">

        <span className="rounded-full bg-danger/10 px-2.5 py-1 text-[10px] font-medium text-danger">
          {counts.unavailable} unavailable
        </span>

        <span className="rounded-full bg-success/10 px-2.5 py-1 text-[10px] font-medium text-success">
          {counts.preferred} preferred
        </span>

        <span className="rounded-full bg-warning/10 px-2.5 py-1 text-[10px] font-medium text-warning">
          {counts.avoid} avoid
        </span>

      </div>

      {counts.total === 0 ? (

        <div className="rounded-lg border border-dashed border-border bg-background p-3">
          <p className="text-xs text-muted">
            No availability rules recorded.
          </p>
        </div>

      ) : (

        <div className="flex items-center gap-2 text-xs text-muted">

          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />

          {counts.effective} enabled rules within
          their effective date ranges today.

        </div>

      )}

      <footer className="space-y-3 border-t border-border pt-3">

        <Link
          href={`/availability/${athlete.id}`}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-medium text-primary-foreground hover:opacity-90"
        >

          <CalendarClock className="h-4 w-4" />

          View availability

          <ArrowUpRight className="h-3 w-3" />

        </Link>

        <div className="flex flex-wrap justify-between gap-2">

          <Link
            href={`/class-schedules/${athlete.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
          >
            <GraduationCap className="h-3.5 w-3.5" />

            Class schedules
          </Link>

          <Link
            href={`/roster/${athlete.id}`}
            className="text-xs font-medium text-muted hover:text-primary"
          >
            Athlete profile
          </Link>

        </div>

      </footer>

    </article>
  );
}


// =========================================================
// DIRECTORY COMPONENT
// =========================================================

export function TeamAvailabilityDirectory({
  athletes,
  today,
}: TeamAvailabilityDirectoryProps) {

  const [search, setSearch] =
    useState("");

  const [positionId, setPositionId] =
    useState("all");

  const [coverage, setCoverage] =
    useState<CoverageFilter>("all");

  const [roster, setRoster] =
    useState<RosterFilter>("current");

  const [sort, setSort] =
    useState<SortOption>("name");


  // =======================================================
  // POSITION OPTIONS
  // =======================================================

  const positions = useMemo(() => {
    const unique = new Map<
      string,
      {
        id: string;
        name: string;
        abbreviation: string;
        sortOrder: number;
      }
    >();

    for (const athlete of athletes) {
      for (const position of athlete.positions) {
        unique.set(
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

    return [...unique.values()].sort(
      (first, second) =>
        first.sortOrder - second.sortOrder ||
        first.name.localeCompare(second.name)
    );
  }, [athletes]);


  // =======================================================
  // FILTER AND SORT
  // =======================================================

  const visibleAthletes = useMemo(() => {
    const normalizedSearch =
      search.trim().toLowerCase();

    return athletes
      .filter((athlete) => {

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
          positionId !== "all" &&
          !athlete.positions.some(
            (position) =>
              position.positionId === positionId
          )
        ) {
          return false;
        }

        const rules = athlete.availability;

        if (
          coverage === "with_rules" &&
          rules.length === 0
        ) {
          return false;
        }

        if (
          coverage === "without_rules" &&
          rules.length > 0
        ) {
          return false;
        }

        if (
          coverage === "enabled" &&
          !rules.some((rule) => rule.isActive)
        ) {
          return false;
        }

        if (normalizedSearch) {
          const searchableText = [
            athlete.displayName,
            athlete.firstName,
            athlete.lastName,
            athlete.preferredName ?? "",
            athlete.jerseyNumber ?? "",

            ...athlete.positions.flatMap(
              (position) => [
                position.name,
                position.abbreviation,
              ]
            ),
          ]
            .join(" ")
            .toLowerCase();

          if (
            !normalizedSearch
              .split(/\s+/)
              .every((term) =>
                searchableText.includes(term)
              )
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((first, second) => {

        const compareNames =
          first.displayName.localeCompare(
            second.displayName
          ) ||
          first.id.localeCompare(second.id);

        if (sort === "rules") {
          return (
            second.availability.length -
              first.availability.length ||
            compareNames
          );
        }

        if (sort === "jersey") {
          if (
            first.jerseyNumber === null &&
            second.jerseyNumber !== null
          ) {
            return 1;
          }

          if (
            second.jerseyNumber === null &&
            first.jerseyNumber !== null
          ) {
            return -1;
          }

          return (
            (first.jerseyNumber ?? "")
              .localeCompare(
                second.jerseyNumber ?? "",
                undefined,
                { numeric: true }
              ) ||
            compareNames
          );
        }

        return compareNames;
      });

  }, [
    athletes,
    search,
    positionId,
    coverage,
    roster,
    sort,
  ]);


  // =======================================================
  // RESET
  // =======================================================

  function resetFilters(): void {
    setSearch("");
    setPositionId("all");
    setCoverage("all");
    setRoster("current");
    setSort("name");
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section className="min-w-0 space-y-5">

      <header className="rounded-xl border border-border bg-surface p-5">

        <div className="flex items-start gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Athlete availability directory
            </h2>

            <p className="mt-1 text-sm text-muted">
              Review and manage individual athlete
              scheduling commitments.
            </p>
          </div>

        </div>

      </header>

      <section className="space-y-4 rounded-xl border border-border bg-surface p-4">

        <label className="relative block">

          <span className="sr-only">
            Search athletes
          </span>

          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search names, jersey numbers, positions..."
            className="w-full rounded-lg border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted"
          />

        </label>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">
              Position
            </span>

            <select
              value={positionId}
              onChange={(event) =>
                setPositionId(event.target.value)
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="all">
                All positions
              </option>

              {positions.map((position) => (
                <option
                  key={position.id}
                  value={position.id}
                >
                  {position.name}
                </option>
              ))}

            </select>

          </label>

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">
              Rule coverage
            </span>

            <select
              value={coverage}
              onChange={(event) =>
                setCoverage(
                  event.target.value as CoverageFilter
                )
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="all">
                All athletes
              </option>

              <option value="with_rules">
                With rules
              </option>

              <option value="without_rules">
                Without rules
              </option>

              <option value="enabled">
                With enabled rules
              </option>
            </select>

          </label>

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">
              Roster
            </span>

            <select
              value={roster}
              onChange={(event) =>
                setRoster(
                  event.target.value as RosterFilter
                )
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="current">
                Current roster
              </option>

              <option value="historical">
                Historical athletes
              </option>

              <option value="all">
                All roster records
              </option>
            </select>

          </label>

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">
              Sort by
            </span>

            <select
              value={sort}
              onChange={(event) =>
                setSort(
                  event.target.value as SortOption
                )
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="name">
                Athlete name
              </option>

              <option value="jersey">
                Jersey number
              </option>

              <option value="rules">
                Most rules
              </option>
            </select>

          </label>

        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">

          <p
            aria-live="polite"
            className="text-xs text-muted"
          >
            Showing {visibleAthletes.length} of{" "}
            {athletes.length} athletes
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-primary hover:underline"
          >
            Reset filters
          </button>

        </div>

      </section>

      {visibleAthletes.length > 0 ? (

        <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">

          {visibleAthletes.map((athlete) => (

            <AvailabilityDirectoryCard
              key={athlete.id}
              athlete={athlete}
              today={today}
            />

          ))}

        </div>

      ) : (

        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">

          <Users className="mx-auto h-8 w-8 text-muted" />

          <h3 className="mt-4 text-sm font-semibold text-foreground">
            No matching athletes
          </h3>

          <p className="mt-2 text-sm text-muted">
            Adjust the filters or add athletes
            to the team roster.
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

      <p className="px-1 text-xs leading-relaxed text-muted">

        Rule coverage indicates whether availability
        records exist. Athletes without rules may
        still have unrecorded scheduling conflicts.
        Enabled rules may include future or expired
        date ranges.

      </p>

    </section>
  );
}