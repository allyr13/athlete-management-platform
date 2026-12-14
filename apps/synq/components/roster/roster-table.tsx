"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  SearchX,
  RotateCcw,
  Users,
} from "lucide-react";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  DEFAULT_ROSTER_FILTERS,
  filterRosterAthletes,
  getRosterPositionOptions,
  type RosterFilters as RosterFilterValues,
} from "../../lib/roster-filters";

import {
  RosterFilters,
} from "./roster-filters";

import {
  RosterTableContent,
} from "./roster-table-content";

type RosterTableProps = {
  athletes: RosterAthlete[];
  teamId: string;
  teamName: string;
  canCreate: boolean;
};

// =========================================================
// FILTERED EMPTY STATE
// =========================================================

function FilteredEmptyState({
  isCurrentRoster,
  onReset,
  onShowAll,
}: {
  isCurrentRoster: boolean;
  onReset: () => void;
  onShowAll: () => void;
}) {
  const Icon = isCurrentRoster
    ? Users
    : SearchX;

  return (
    <section className="rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-12">

      <div className="mx-auto flex max-w-md flex-col items-center text-center">

        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">

          <Icon className="h-8 w-8" />

        </div>

        <h2 className="mt-5 text-lg font-semibold">

          {isCurrentRoster
            ? "No current roster athletes"
            : "No matching athletes"}

        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted">

          {isCurrentRoster
            ? "There are no athletes in the current roster. Former athlete records are still available."
            : "No athletes match your current search and filters. Try adjusting your selections."}

        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">

          {!isCurrentRoster && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background"
            >
              <RotateCcw className="h-4 w-4" />

              Reset filters
            </button>
          )}

          <button
            type="button"
            onClick={onShowAll}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Users className="h-4 w-4" />

            Show all athletes
          </button>

        </div>

      </div>

    </section>
  );
}

// =========================================================
// ROSTER WORKSPACE
// =========================================================

function RosterTableWorkspace({
  athletes,
  teamId,
  teamName,
  canCreate,
}: RosterTableProps) {
  const [filters, setFilters] =
    useState<RosterFilterValues>({
      ...DEFAULT_ROSTER_FILTERS,
    });

  // Available positions are derived from
  // the complete team roster.

  const positions = useMemo(
    () => getRosterPositionOptions(athletes),
    [athletes]
  );

  // Search, filter, and sort the roster
  // without modifying the original array.

  const filteredAthletes = useMemo(
    () => filterRosterAthletes(athletes, filters),
    [athletes, filters]
  );

  const isDefaultCurrentRoster =
    filters.status === "current" &&
    filters.search.trim() === "" &&
    filters.positionId === "all";

  function resetFilters() {
    setFilters({
      ...DEFAULT_ROSTER_FILTERS,
    });
  }

  function showAllAthletes() {
    setFilters({
      ...DEFAULT_ROSTER_FILTERS,
      status: "all",
    });
  }

  // Preserve the original empty state
  // when the team has no athlete records.

  if (athletes.length === 0) {
    return (
      <RosterTableContent
        athletes={athletes}
        teamId={teamId}
        teamName={teamName}
        canCreate={canCreate}
      />
    );
  }

  return (
    <div className="space-y-4">

      {/* FILTER CONTROLS */}

      <RosterFilters
        filters={filters}
        positions={positions}
        totalCount={athletes.length}
        filteredCount={filteredAthletes.length}
        onChange={setFilters}
        onReset={resetFilters}
      />

      {/* FILTERED RESULTS */}

      {filteredAthletes.length === 0 ? (
        <FilteredEmptyState
          isCurrentRoster={isDefaultCurrentRoster}
          onReset={resetFilters}
          onShowAll={showAllAthletes}
        />
      ) : (
        <RosterTableContent
          athletes={filteredAthletes}
          teamId={teamId}
          teamName={teamName}
          canCreate={canCreate}
        />
      )}

    </div>
  );
}

// =========================================================
// PUBLIC COMPONENT
// =========================================================

export function RosterTable(
  props: RosterTableProps
) {
  return (
    <RosterTableWorkspace
      key={props.teamId}
      {...props}
    />
  );
}