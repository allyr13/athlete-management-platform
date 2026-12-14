"use client";

import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  X,
} from "lucide-react";

import {
  ROSTER_STATUSES,
} from "@repo/supabase/types/athletes";

import {
  hasActiveRosterFilters,
  type RosterFilters as RosterFilterValues,
  type RosterStatusFilter,
  type RosterSortOption,
  type RosterPositionOption,
} from "../../lib/roster-filters";

type RosterFiltersProps = {
  filters: RosterFilterValues;
  positions: RosterPositionOption[];
  totalCount: number;
  filteredCount: number;
  onChange: (filters: RosterFilterValues) => void;
  onReset: () => void;
};

const selectClassName =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const SORT_OPTIONS: {
  value: RosterSortOption;
  label: string;
}[] = [
  {
    value: "last-name-asc",
    label: "Last name (A–Z)",
  },
  {
    value: "last-name-desc",
    label: "Last name (Z–A)",
  },
  {
    value: "first-name-asc",
    label: "First name (A–Z)",
  },
  {
    value: "jersey-asc",
    label: "Jersey number (ascending)",
  },
  {
    value: "jersey-desc",
    label: "Jersey number (descending)",
  },
  {
    value: "joined-newest",
    label: "Newest athletes",
  },
  {
    value: "joined-oldest",
    label: "Oldest athletes",
  },
];

export function RosterFilters({
  filters,
  positions,
  totalCount,
  filteredCount,
  onChange,
  onReset,
}: RosterFiltersProps) {
  const hasFilters =
    hasActiveRosterFilters(filters);

  function updateFilter<
    K extends keyof RosterFilterValues
  >(
    key: K,
    value: RosterFilterValues[K]
  ) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">

      {/* HEADER */}

      <div className="mb-4 flex items-center justify-between gap-3">

        <div className="flex items-center gap-2">

          <SlidersHorizontal className="h-4 w-4 text-primary" />

          <h2 className="text-sm font-semibold">
            Search and filters
          </h2>

        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasFilters}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />

          Reset filters
        </button>

      </div>

      {/* SEARCH AND FILTER CONTROLS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-12">

        {/* SEARCH */}

        <div className="space-y-1.5 sm:col-span-2 xl:col-span-5">

          <label
            htmlFor="roster-search"
            className="text-xs font-medium text-muted"
          >
            Search athletes
          </label>

          <div className="relative">

            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />

            <input
              id="roster-search"
              type="search"
              value={filters.search}
              onChange={(event) =>
                updateFilter(
                  "search",
                  event.target.value
                )
              }
              placeholder="Name, email, or jersey number..."
              autoComplete="off"
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-10 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden"
            />

            {filters.search && (
              <button
                type="button"
                onClick={() =>
                  updateFilter("search", "")
                }
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-surface hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}

          </div>

        </div>

        {/* STATUS */}

        <div className="space-y-1.5 xl:col-span-2">

          <label
            htmlFor="roster-status-filter"
            className="text-xs font-medium text-muted"
          >
            Roster status
          </label>

          <select
            id="roster-status-filter"
            value={filters.status}
            onChange={(event) =>
              updateFilter(
                "status",
                event.target.value as RosterStatusFilter
              )
            }
            className={selectClassName}
          >

            <optgroup label="Roster views">

              <option value="current">
                Current roster
              </option>

              <option value="former">
                Former athletes
              </option>

              <option value="all">
                All athletes
              </option>

            </optgroup>

            <optgroup label="Individual statuses">

              {ROSTER_STATUSES.map((status) => (
                <option
                  key={status.value}
                  value={status.value}
                >
                  {status.label}
                </option>
              ))}

            </optgroup>

          </select>

        </div>

        {/* POSITION */}

        <div className="space-y-1.5 xl:col-span-2">

          <label
            htmlFor="roster-position-filter"
            className="text-xs font-medium text-muted"
          >
            Position
          </label>

          <select
            id="roster-position-filter"
            value={filters.positionId}
            onChange={(event) =>
              updateFilter(
                "positionId",
                event.target.value
              )
            }
            className={selectClassName}
          >

            <option value="all">
              All positions
            </option>

            <option value="unassigned">
              Not assigned
            </option>

            {positions.map((position) => (
              <option
                key={position.id}
                value={position.id}
              >
                {position.abbreviation}
                {" — "}
                {position.name}
              </option>
            ))}

          </select>

        </div>

        {/* SORT */}

        <div className="space-y-1.5 sm:col-span-2 xl:col-span-3">

          <label
            htmlFor="roster-sort"
            className="text-xs font-medium text-muted"
          >
            Sort by
          </label>

          <select
            id="roster-sort"
            value={filters.sort}
            onChange={(event) =>
              updateFilter(
                "sort",
                event.target.value as RosterSortOption
              )
            }
            className={selectClassName}
          >

            {SORT_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}

          </select>

        </div>

      </div>

      {/* RESULTS SUMMARY */}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">

        <p
          aria-live="polite"
          className="text-xs text-muted"
        >
          Showing{" "}

          <span className="font-semibold text-foreground">
            {filteredCount}
          </span>

          {" "}of{" "}

          <span className="font-semibold text-foreground">
            {totalCount}
          </span>

          {" "}athletes
        </p>

        {hasFilters && (
          <span className="rounded-md bg-primary-soft px-2 py-1 text-xs font-medium text-primary">
            Filters applied
          </span>
        )}

      </div>

    </section>
  );
}