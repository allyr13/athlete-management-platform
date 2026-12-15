"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  Filter,
  Layers,
  Search,
  X,
} from "lucide-react";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  PRACTICE_GROUP_MEMBERSHIP_TYPES,
  sortPracticeGroups,
  type PracticeGroupMembershipType,
  type ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  PracticeGroupSelectablePosition,
} from "./practice-group-form";

import {
  PracticeGroupCard,
} from "./practice-group-card";

import {
  CreatePracticeGroupDialog,
} from "./create-practice-group-dialog";


// =========================================================
// FILTER TYPES
// =========================================================

type StatusFilter =
  | "all"
  | "active"
  | "inactive";

type MembershipFilter =
  | "all"
  | PracticeGroupMembershipType;

type EligibilityFilter =
  | "all"
  | "schedulable"
  | "not_schedulable"
  | "empty";

type SortOption =
  | "default"
  | "name"
  | "members_desc"
  | "members_asc"
  | "updated";


// =========================================================
// COMPONENT PROPS
// =========================================================

type PracticeGroupDirectoryProps = {
  teamId: string;

  organizationId: string;

  teamName: string;

  groups: readonly ResolvedPracticeGroup[];

  roster: readonly RosterAthlete[];

  availablePositions:
    readonly PracticeGroupSelectablePosition[];

  totalCurrentAthletes: number;

  canManage: boolean;

  defaultColor?: string;
};


// =========================================================
// SHARED INPUT STYLES
// =========================================================

const SELECT_CLASS_NAME =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2.5 text-sm " +
  "text-foreground outline-none " +
  "focus:border-primary focus:ring-2 " +
  "focus:ring-primary/20";


// =========================================================
// PRACTICE GROUP DIRECTORY
// =========================================================

export function PracticeGroupDirectory({
  teamId,
  organizationId,
  teamName,
  groups,
  roster,
  availablePositions,
  totalCurrentAthletes,
  canManage,
  defaultColor,
}: PracticeGroupDirectoryProps) {

  // =======================================================
  // FILTER STATE
  // =======================================================

  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState<StatusFilter>("all");

  const [membership, setMembership] =
    useState<MembershipFilter>("all");

  const [eligibility, setEligibility] =
    useState<EligibilityFilter>("all");

  const [sort, setSort] =
    useState<SortOption>("default");


  // =======================================================
  // FILTER COUNTS
  // =======================================================

  const activeCount = groups.filter(
    (group) => group.isActive
  ).length;

  const inactiveCount =
    groups.length - activeCount;

  const hasFilters =
    search.trim().length > 0 ||
    status !== "all" ||
    membership !== "all" ||
    eligibility !== "all" ||
    sort !== "default";


  // =======================================================
  // POSITION LOOKUP
  // =======================================================

  const positionLookup = useMemo(
    () =>
      new Map(
        availablePositions.map(
          (position) => [
            position.id,
            position,
          ]
        )
      ),
    [availablePositions]
  );


  // =======================================================
  // FILTER AND SORT GROUPS
  // =======================================================

  const filteredGroups = useMemo(() => {

    const normalizedSearch =
      search.trim().toLowerCase();

    const filtered = groups.filter(
      (group) => {

        // STATUS FILTER

        if (
          status === "active" &&
          !group.isActive
        ) {
          return false;
        }

        if (
          status === "inactive" &&
          group.isActive
        ) {
          return false;
        }


        // MEMBERSHIP FILTER

        if (
          membership !== "all" &&
          group.membershipType !== membership
        ) {
          return false;
        }


        // ELIGIBILITY FILTER

        if (
          eligibility === "schedulable" &&
          !group.isSchedulable
        ) {
          return false;
        }

        if (
          eligibility === "not_schedulable" &&
          group.isSchedulable
        ) {
          return false;
        }

        if (
          eligibility === "empty" &&
          !group.isEmpty
        ) {
          return false;
        }


        // SEARCH FILTER

        if (!normalizedSearch) {
          return true;
        }

        const positionText =
          group.positionIds.flatMap(
            (positionId) => {

              const position =
                positionLookup.get(positionId);

              return position
                ? [
                    position.name,
                    position.abbreviation,
                  ]
                : [];
            }
          );

        const athleteText =
          group.athletes.flatMap(
            (athlete) => [
              athlete.displayName,
              athlete.firstName,
              athlete.lastName,
              athlete.jerseyNumber ?? "",
            ]
          );

        const membershipLabel =
          PRACTICE_GROUP_MEMBERSHIP_TYPES.find(
            (type) =>
              type.value === group.membershipType
          )?.label ?? "";

        const searchableText = [
          group.name,
          group.description ?? "",
          membershipLabel,
          ...positionText,
          ...athleteText,
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          normalizedSearch
        );
      }
    );


    // DEFAULT DISPLAY ORDER

    if (sort === "default") {
      return sortPracticeGroups(filtered);
    }


    // CUSTOM SORTING

    return [...filtered].sort(
      (first, second) => {

        let comparison = 0;

        switch (sort) {

          case "name":
            comparison =
              first.name.localeCompare(
                second.name
              );

            break;

          case "members_desc":
            comparison =
              second.athleteCount -
              first.athleteCount;

            break;

          case "members_asc":
            comparison =
              first.athleteCount -
              second.athleteCount;

            break;

          case "updated":
            comparison =
              new Date(
                second.updatedAt
              ).getTime() -
              new Date(
                first.updatedAt
              ).getTime();

            break;
        }

        return (
          comparison ||
          first.name.localeCompare(
            second.name
          ) ||
          first.id.localeCompare(second.id)
        );
      }
    );

  }, [
    groups,
    search,
    status,
    membership,
    eligibility,
    sort,
    positionLookup,
  ]);


  // =======================================================
  // RESET FILTERS
  // =======================================================

  function resetFilters(): void {
    setSearch("");
    setStatus("all");
    setMembership("all");
    setEligibility("all");
    setSort("default");
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      aria-label="Practice group directory"
      className="space-y-5"
    >

      {/* DIRECTORY HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Practice groups
          </h2>

          <p className="mt-1 text-sm text-muted">
            Organize athletes into reusable
            groups for practices and scheduling.
          </p>
        </div>

        {canManage && groups.length > 0 && (
          <CreatePracticeGroupDialog
            teamId={teamId}
            organizationId={organizationId}
            teamName={teamName}
            roster={roster}
            availablePositions={availablePositions}
            existingGroups={groups}
            defaultColor={defaultColor}
          />
        )}
      </div>


      {/* NO GROUPS CREATED */}

      {groups.length === 0 ? (
        <div
          className="
            rounded-xl border border-dashed
            border-border bg-surface
            px-6 py-16 text-center
          "
        >
          <div
            className="
              mx-auto flex h-16 w-16
              items-center justify-center
              rounded-2xl bg-primary/10
            "
          >
            <Layers className="h-8 w-8 text-primary" />
          </div>

          <h3 className="mt-5 text-lg font-semibold text-foreground">
            No practice groups yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Create groups based on the full roster,
            athlete positions, or manual selections.
            Groups can be reused across academic
            terms and future practice schedules.
          </p>

          {canManage && (
            <div className="mt-6">

              <CreatePracticeGroupDialog
                teamId={teamId}
                organizationId={organizationId}
                teamName={teamName}
                roster={roster}
                availablePositions={availablePositions}
                existingGroups={groups}
                defaultColor={defaultColor}
                buttonLabel="Create first group"
              />
            </div>
          )}
        </div>

      ) : (
        <>

          {/* FILTER PANEL */}

          <div
            className="
              space-y-4 rounded-xl border
              border-border bg-surface p-4
              shadow-sm sm:p-5
            "
          >

            {/* STATUS TABS */}

            <div
              role="group"
              aria-label="Filter by group status"
              className="
                flex flex-wrap items-center
                gap-1 rounded-lg
                bg-background p-1
                sm:w-fit
              "
            >

              {[
                {
                  value: "all",
                  label: "All groups",
                  count: groups.length,
                },
                {
                  value: "active",
                  label: "Active",
                  count: activeCount,
                },
                {
                  value: "inactive",
                  label: "Inactive",
                  count: inactiveCount,
                },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={
                    status === item.value
                  }
                  onClick={() =>
                    setStatus(
                      item.value as StatusFilter
                    )
                  }
                  className={`
                    inline-flex flex-1
                    items-center justify-center
                    gap-2 rounded-md px-3 py-2
                    text-sm font-medium
                    transition sm:flex-none
                    ${
                      status === item.value
                        ? "bg-surface text-primary shadow-sm"
                        : "text-muted hover:text-foreground"
                    }
                  `}
                >
                  {item.label}

                  <span
                    className="
                      rounded-full bg-border/50
                      px-1.5 py-0.5
                      text-xs tabular-nums
                    "
                  >
                    {item.count}
                  </span>
                </button>
              ))}
            </div>


            {/* SEARCH AND FILTERS */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

              {/* SEARCH */}

              <div className="space-y-1.5">

                <label
                  htmlFor="practice-group-search"
                  className="text-xs font-medium text-muted"
                >
                  Search groups
                </label>

                <div className="relative">

                  <Search
                    className="
                      pointer-events-none absolute
                      left-3 top-1/2 h-4 w-4
                      -translate-y-1/2 text-muted
                    "
                  />

                  <input
                    id="practice-group-search"
                    type="search"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Group, athlete, position..."
                    className="
                      w-full rounded-lg
                      border border-border
                      bg-surface py-2.5 pl-9 pr-3
                      text-sm text-foreground
                      outline-none
                      placeholder:text-muted
                      focus:border-primary
                      focus:ring-2
                      focus:ring-primary/20
                    "
                  />
                </div>
              </div>


              {/* MEMBERSHIP TYPE */}

              <div className="space-y-1.5">

                <label
                  htmlFor="practice-group-membership"
                  className="text-xs font-medium text-muted"
                >
                  Membership type
                </label>

                <select
                  id="practice-group-membership"
                  value={membership}
                  onChange={(event) =>
                    setMembership(
                      event.target.value as MembershipFilter
                    )
                  }
                  className={SELECT_CLASS_NAME}
                >
                  <option value="all">
                    All membership types
                  </option>

                  {PRACTICE_GROUP_MEMBERSHIP_TYPES.map(
                    (type) => (
                      <option
                        key={type.value}
                        value={type.value}
                      >
                        {type.label}
                      </option>
                    )
                  )}
                </select>
              </div>


              {/* ELIGIBILITY */}

              <div className="space-y-1.5">

                <label
                  htmlFor="practice-group-eligibility"
                  className="text-xs font-medium text-muted"
                >
                  Scheduling eligibility
                </label>

                <select
                  id="practice-group-eligibility"
                  value={eligibility}
                  onChange={(event) =>
                    setEligibility(
                      event.target.value as EligibilityFilter
                    )
                  }
                  className={SELECT_CLASS_NAME}
                >
                  <option value="all">
                    All groups
                  </option>

                  <option value="schedulable">
                    Eligible
                  </option>

                  <option value="not_schedulable">
                    Not eligible
                  </option>

                  <option value="empty">
                    Empty groups
                  </option>
                </select>
              </div>


              {/* SORT */}

              <div className="space-y-1.5">

                <label
                  htmlFor="practice-group-sort"
                  className="text-xs font-medium text-muted"
                >
                  Sort by
                </label>

                <select
                  id="practice-group-sort"
                  value={sort}
                  onChange={(event) =>
                    setSort(
                      event.target.value as SortOption
                    )
                  }
                  className={SELECT_CLASS_NAME}
                >
                  <option value="default">
                    Display order
                  </option>

                  <option value="name">
                    Name (A–Z)
                  </option>

                  <option value="members_desc">
                    Most members
                  </option>

                  <option value="members_asc">
                    Fewest members
                  </option>

                  <option value="updated">
                    Recently updated
                  </option>
                </select>
              </div>
            </div>


            {/* FILTER RESULTS */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">

              <p
                aria-live="polite"
                className="text-sm text-muted"
              >
                Showing{" "}
                <span className="font-medium text-foreground">
                  {filteredGroups.length}
                </span>{" "}
                of {groups.length} groups
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="
                    inline-flex items-center
                    gap-1.5 text-sm font-medium
                    text-primary hover:underline
                  "
                >
                  <X className="h-4 w-4" />

                  Reset filters
                </button>
              )}
            </div>
          </div>


          {/* NO MATCHING GROUPS */}

          {filteredGroups.length === 0 ? (
            <div
              className="
                rounded-xl border border-dashed
                border-border bg-surface
                px-6 py-12 text-center
              "
            >
              <Filter className="mx-auto h-8 w-8 text-muted" />

              <h3 className="mt-4 text-base font-semibold text-foreground">
                No matching practice groups
              </h3>

              <p className="mt-2 text-sm text-muted">
                Adjust your search or filters
                to find other groups.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="
                  mt-5 rounded-lg border
                  border-border bg-background
                  px-4 py-2 text-sm font-medium
                  text-foreground
                  hover:bg-primary/5
                "
              >
                Clear all filters
              </button>
            </div>

          ) : (

            /* PRACTICE GROUP GRID */

            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 2xl:grid-cols-3">

              {filteredGroups.map(
                (group) => (
                  <PracticeGroupCard
                    key={group.id}
                    teamId={teamId}
                    organizationId={organizationId}
                    teamName={teamName}
                    group={group}
                    roster={roster}
                    availablePositions={
                      availablePositions
                    }
                    totalCurrentAthletes={
                      totalCurrentAthletes
                    }
                    canManage={canManage}
                  />
                )
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}