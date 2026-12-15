"use client";

import Link from "next/link";

import {
  useId,
  useMemo,
  useState,
} from "react";

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Filter,
  Layers,
  Search,
  Users,
  X,
} from "lucide-react";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  PracticeGroupRosterAthlete,
} from "../../lib/practice-groups";

import type {
  PracticeGroupSelectablePosition,
} from "./practice-group-form";


// =========================================================
// FILTER TYPES
// =========================================================

type RosterFilter =
  | "current"
  | "historical"
  | "all";

type MembershipFilter =
  | "all"
  | "assigned"
  | "unassigned"
  | "multiple"
  | "inactive_only";

type SortOption =
  | "name"
  | "jersey"
  | "memberships_desc"
  | "memberships_asc";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AthleteMembershipDirectoryProps = {
  athletes:
    readonly PracticeGroupRosterAthlete[];

  groups:
    readonly ResolvedPracticeGroup[];

  availablePositions:
    readonly PracticeGroupSelectablePosition[];
};


// =========================================================
// SHARED STYLES
// =========================================================

const SELECT_CLASS_NAME =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2.5 text-sm " +
  "text-foreground outline-none " +
  "focus:border-primary focus:ring-2 " +
  "focus:ring-primary/20";


// =========================================================
// ATHLETE NAME SORTING
// =========================================================

function compareAthleteNames(
  first: PracticeGroupRosterAthlete,
  second: PracticeGroupRosterAthlete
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


// =========================================================
// ATHLETE MEMBERSHIP DIRECTORY
// =========================================================

export function AthleteMembershipDirectory({
  athletes,
  groups,
  availablePositions,
}: AthleteMembershipDirectoryProps) {

  const id = useId();


  // =======================================================
  // FILTER STATE
  // =======================================================

  const [search, setSearch] =
    useState("");

  const [rosterFilter, setRosterFilter] =
    useState<RosterFilter>("current");

  const [membershipFilter, setMembershipFilter] =
    useState<MembershipFilter>("all");

  const [positionFilter, setPositionFilter] =
    useState("all");

  const [groupFilter, setGroupFilter] =
    useState("all");

  const [sort, setSort] =
    useState<SortOption>("name");


  // =======================================================
  // CURRENT ROSTER
  // =======================================================

  const currentAthletes = useMemo(
    () =>
      athletes.filter(
        (athlete) =>
          athlete.isCurrentRosterAthlete
      ),
    [athletes]
  );

  const historicalAthleteCount =
    athletes.length -
    currentAthletes.length;


  // =======================================================
  // MEMBERSHIP STATISTICS
  // =======================================================

  const statistics = useMemo(() => {

    const assigned =
      currentAthletes.filter(
        (athlete) =>
          athlete.activePracticeGroupCount > 0
      ).length;

    const unassigned =
      currentAthletes.length - assigned;

    const multiple =
      currentAthletes.filter(
        (athlete) =>
          athlete.activePracticeGroupCount > 1
      ).length;

    const totalMemberships =
      currentAthletes.reduce(
        (total, athlete) =>
          total +
          athlete.activePracticeGroupCount,
        0
      );

    return {
      assigned,

      unassigned,

      multiple,

      totalMemberships,
    };

  }, [currentAthletes]);


  // =======================================================
  // GROUP OPTIONS
  // =======================================================

  const groupOptions = useMemo(
    () =>
      [...groups].sort(
        (first, second) =>
          Number(second.isActive) -
            Number(first.isActive) ||
          first.name.localeCompare(
            second.name
          ) ||
          first.id.localeCompare(second.id)
      ),
    [groups]
  );


  // =======================================================
  // FILTER AND SORT ATHLETES
  // =======================================================

  const filteredAthletes = useMemo(() => {

    const normalizedSearch =
      search.trim().toLowerCase();

    const filtered = athletes.filter(
      (athlete) => {

        // ROSTER STATUS

        if (
          rosterFilter === "current" &&
          !athlete.isCurrentRosterAthlete
        ) {
          return false;
        }

        if (
          rosterFilter === "historical" &&
          athlete.isCurrentRosterAthlete
        ) {
          return false;
        }


        // MEMBERSHIP STATUS

        if (
          membershipFilter === "assigned" &&
          athlete.activePracticeGroupCount === 0
        ) {
          return false;
        }

        if (
          membershipFilter === "unassigned" &&
          athlete.activePracticeGroupCount > 0
        ) {
          return false;
        }

        if (
          membershipFilter === "multiple" &&
          athlete.activePracticeGroupCount < 2
        ) {
          return false;
        }

        if (
          membershipFilter === "inactive_only" &&
          (
            athlete.practiceGroupCount === 0 ||
            athlete.activePracticeGroupCount > 0
          )
        ) {
          return false;
        }


        // POSITION FILTER

        if (
          positionFilter !== "all" &&
          !athlete.positions.some(
            (position) =>
              position.positionId ===
              positionFilter
          )
        ) {
          return false;
        }


        // PRACTICE GROUP FILTER

        if (
          groupFilter !== "all" &&
          !athlete.practiceGroups.some(
            (group) =>
              group.id === groupFilter
          )
        ) {
          return false;
        }


        // SEARCH

        if (!normalizedSearch) {
          return true;
        }

        const searchableText = [
          athlete.displayName,

          athlete.firstName,

          athlete.lastName,

          athlete.preferredName ?? "",

          athlete.jerseyNumber ?? "",

          athlete.jerseyNumber !== null
            ? `#${athlete.jerseyNumber}`
            : "",

          ...athlete.positions.flatMap(
            (position) => [
              position.name,
              position.abbreviation,
            ]
          ),

          ...athlete.practiceGroups.map(
            (group) => group.name
          ),
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          normalizedSearch
        );
      }
    );


    // SORT ATHLETES

    return filtered.sort(
      (first, second) => {

        let comparison = 0;

        switch (sort) {

          case "jersey":
            comparison =
              (
                first.jerseyNumber === null
                  ? Number.MAX_SAFE_INTEGER
                  : Number(first.jerseyNumber)
              ) -
              (
                second.jerseyNumber === null
                  ? Number.MAX_SAFE_INTEGER
                  : Number(second.jerseyNumber)
              );

            break;

          case "memberships_desc":
            comparison =
              second.activePracticeGroupCount -
              first.activePracticeGroupCount;

            break;

          case "memberships_asc":
            comparison =
              first.activePracticeGroupCount -
              second.activePracticeGroupCount;

            break;

          case "name":
            break;
        }

        return (
          comparison ||
          compareAthleteNames(
            first,
            second
          )
        );
      }
    );

  }, [
    athletes,
    search,
    rosterFilter,
    membershipFilter,
    positionFilter,
    groupFilter,
    sort,
  ]);


  // =======================================================
  // FILTER STATE
  // =======================================================

  const hasFilters =
    search.trim().length > 0 ||
    rosterFilter !== "current" ||
    membershipFilter !== "all" ||
    positionFilter !== "all" ||
    groupFilter !== "all" ||
    sort !== "name";


  // =======================================================
  // RESET FILTERS
  // =======================================================

  function resetFilters(): void {
    setSearch("");
    setRosterFilter("current");
    setMembershipFilter("all");
    setPositionFilter("all");
    setGroupFilter("all");
    setSort("name");
  }


  // =======================================================
  // STATISTIC CARDS
  // =======================================================

  const statisticCards = [
    {
      label: "Assigned athletes",

      value: statistics.assigned,

      description:
        "At least one active group",

      icon: CheckCircle2,

      iconClassName:
        "bg-success/10 text-success",
    },

    {
      label: "Unassigned athletes",

      value: statistics.unassigned,

      description:
        "No active practice groups",

      icon: AlertTriangle,

      iconClassName:
        statistics.unassigned > 0
          ? "bg-warning/10 text-warning"
          : "bg-success/10 text-success",
    },

    {
      label: "Multiple memberships",

      value: statistics.multiple,

      description:
        "Two or more active groups",

      icon: Layers,

      iconClassName:
        "bg-primary/10 text-primary",
    },

    {
      label: "Total memberships",

      value: statistics.totalMemberships,

      description:
        "Across all active groups",

      icon: Users,

      iconClassName:
        "bg-primary/10 text-primary",
    },
  ];


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      aria-label="Athlete practice group memberships"
      className="min-w-0 space-y-5"
    >

      {/* =================================================
          DIRECTORY HEADER
      ================================================= */}

      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Athlete memberships
        </h2>

        <p className="mt-1 text-sm leading-relaxed text-muted">
          Review practice group assignments,
          overlapping memberships, and athletes
          without active groups.
        </p>
      </div>


      {/* =================================================
          MEMBERSHIP STATISTICS
      ================================================= */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statisticCards.map((statistic) => {

          const Icon = statistic.icon;

          return (
            <div
              key={statistic.label}
              className="
                min-w-0 rounded-xl border
                border-border bg-surface
                p-5 shadow-sm
              "
            >
              <div className="flex items-start justify-between gap-3">

                <div className="min-w-0">

                  <p className="text-sm font-medium text-muted">
                    {statistic.label}
                  </p>

                  <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">
                    {statistic.value}
                  </p>
                </div>

                <div
                  className={`
                    flex h-10 w-10 shrink-0
                    items-center justify-center
                    rounded-xl
                    ${statistic.iconClassName}
                  `}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <p className="mt-3 text-xs text-muted">
                {statistic.description}
              </p>
            </div>
          );
        })}
      </div>


      {/* =================================================
          MEMBERSHIP INFORMATION
      ================================================= */}

      <div
        className="
          flex items-start gap-3
          rounded-xl border border-border
          bg-surface p-4
        "
      >
        <Layers className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

        <div>
          <p className="text-sm font-medium text-foreground">
            Athletes can belong to multiple practice groups
          </p>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            Overlapping memberships are expected.
            During scheduling, each athlete will
            be counted only once within a combined
            participant list. Scheduling conflicts
            between separate activities will be
            evaluated independently.
          </p>
        </div>
      </div>


      {/* =================================================
          FILTER PANEL
      ================================================= */}

      <div
        className="
          space-y-4 rounded-xl border
          border-border bg-surface
          p-4 shadow-sm sm:p-5
        "
      >

        {/* ROSTER STATUS TABS */}

        <div
          role="group"
          aria-label="Filter athletes by roster status"
          className="
            flex flex-wrap items-center
            gap-1 rounded-lg
            bg-background p-1 sm:w-fit
          "
        >
          {[
            {
              value: "current",
              label: "Current roster",
              count: currentAthletes.length,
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
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={
                rosterFilter === item.value
              }
              onClick={() =>
                setRosterFilter(
                  item.value as RosterFilter
                )
              }
              className={`
                inline-flex flex-1
                items-center justify-center
                gap-2 rounded-md px-3 py-2
                text-sm font-medium
                transition sm:flex-none
                ${
                  rosterFilter === item.value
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


        {/* FILTER CONTROLS */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">

          {/* SEARCH */}

          <div className="space-y-1.5">

            <label
              htmlFor={`${id}-search`}
              className="text-xs font-medium text-muted"
            >
              Search athletes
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
                id={`${id}-search`}
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Name, number, group..."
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


          {/* MEMBERSHIP FILTER */}

          <div className="space-y-1.5">

            <label
              htmlFor={`${id}-membership`}
              className="text-xs font-medium text-muted"
            >
              Membership status
            </label>

            <select
              id={`${id}-membership`}
              value={membershipFilter}
              onChange={(event) =>
                setMembershipFilter(
                  event.target.value as MembershipFilter
                )
              }
              className={SELECT_CLASS_NAME}
            >
              <option value="all">
                All memberships
              </option>

              <option value="assigned">
                Assigned to active groups
              </option>

              <option value="unassigned">
                No active groups
              </option>

              <option value="multiple">
                Multiple active groups
              </option>

              <option value="inactive_only">
                Inactive groups only
              </option>
            </select>
          </div>


          {/* POSITION FILTER */}

          <div className="space-y-1.5">

            <label
              htmlFor={`${id}-position`}
              className="text-xs font-medium text-muted"
            >
              Position
            </label>

            <select
              id={`${id}-position`}
              value={positionFilter}
              onChange={(event) =>
                setPositionFilter(
                  event.target.value
                )
              }
              className={SELECT_CLASS_NAME}
            >
              <option value="all">
                All positions
              </option>

              {availablePositions.map(
                (position) => (
                  <option
                    key={position.id}
                    value={position.id}
                  >
                    {position.abbreviation}
                    {" — "}
                    {position.name}
                  </option>
                )
              )}
            </select>
          </div>


          {/* GROUP FILTER */}

          <div className="space-y-1.5">

            <label
              htmlFor={`${id}-group`}
              className="text-xs font-medium text-muted"
            >
              Practice group
            </label>

            <select
              id={`${id}-group`}
              value={groupFilter}
              onChange={(event) =>
                setGroupFilter(
                  event.target.value
                )
              }
              className={SELECT_CLASS_NAME}
            >
              <option value="all">
                All practice groups
              </option>

              {groupOptions.map((group) => (
                <option
                  key={group.id}
                  value={group.id}
                >
                  {group.name}

                  {!group.isActive
                    ? " (Inactive)"
                    : ""}
                </option>
              ))}
            </select>
          </div>


          {/* SORT */}

          <div className="space-y-1.5">

            <label
              htmlFor={`${id}-sort`}
              className="text-xs font-medium text-muted"
            >
              Sort by
            </label>

            <select
              id={`${id}-sort`}
              value={sort}
              onChange={(event) =>
                setSort(
                  event.target.value as SortOption
                )
              }
              className={SELECT_CLASS_NAME}
            >
              <option value="name">
                Last name (A–Z)
              </option>

              <option value="jersey">
                Jersey number
              </option>

              <option value="memberships_desc">
                Most active groups
              </option>

              <option value="memberships_asc">
                Fewest active groups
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
              {filteredAthletes.length}
            </span>

            {" "}of {athletes.length} athletes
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


      {/* =================================================
          EMPTY DIRECTORY
      ================================================= */}

      {filteredAthletes.length === 0 ? (
        <div
          className="
            rounded-xl border border-dashed
            border-border bg-surface
            px-6 py-12 text-center
          "
        >
          <Filter className="mx-auto h-8 w-8 text-muted" />

          <h3 className="mt-4 text-base font-semibold text-foreground">
            {athletes.length === 0
              ? "No athletes on the roster"
              : "No matching athletes"}
          </h3>

          <p className="mt-2 text-sm text-muted">
            {athletes.length === 0
              ? "Add athletes to the team roster to review their practice group memberships."
              : "Adjust your search or filters to find other athletes."}
          </p>

          {athletes.length === 0 ? (
            <Link
              href="/roster"
              className="
                mt-5 inline-flex items-center
                gap-2 rounded-lg bg-primary
                px-4 py-2 text-sm font-medium
                text-primary-foreground
              "
            >
              View roster

              <ArrowUpRight className="h-4 w-4" />
            </Link>

          ) : (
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
              Reset filters
            </button>
          )}
        </div>

      ) : (

        /* ===============================================
            ATHLETE MEMBERSHIP TABLE
        =============================================== */

        <div
          className="
            min-w-0 overflow-hidden
            rounded-xl border border-border
            bg-surface shadow-sm
          "
        >
          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-left">

              <thead className="border-b border-border bg-background">

                <tr>

                  <th
                    scope="col"
                    className="px-5 py-3 text-xs font-semibold text-muted"
                  >
                    Athlete
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-muted"
                  >
                    Positions
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-muted"
                  >
                    Practice groups
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-muted"
                  >
                    Active groups
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-muted"
                  >
                    Membership status
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 text-right text-xs font-semibold text-muted"
                  >
                    Profile
                  </th>
                </tr>
              </thead>


              {/* ATHLETE ROWS */}

              <tbody className="divide-y divide-border">

                {filteredAthletes.map(
                  (athlete) => {

                    const initials = (
                      athlete.firstName.charAt(0) +
                      athlete.lastName.charAt(0)
                    ).toUpperCase();

                    const memberships = [
                      ...athlete.practiceGroups,
                    ].sort(
                      (first, second) =>
                        Number(second.isActive) -
                          Number(first.isActive) ||
                        first.name.localeCompare(
                          second.name
                        ) ||
                        first.id.localeCompare(
                          second.id
                        )
                    );

                    const rosterHref =
                      `/roster/${athlete.id}`;

                    return (
                      <tr
                        key={athlete.id}
                        className="
                          align-top transition
                          hover:bg-background/50
                        "
                      >

                        {/* ATHLETE IDENTITY */}

                        <td className="px-5 py-4">

                          <div className="flex items-center gap-3">

                            <div
                              className="
                                flex h-10 w-10
                                shrink-0 items-center
                                justify-center
                                rounded-full
                                bg-primary/10
                                text-xs font-semibold
                                text-primary
                              "
                            >
                              {athlete.jerseyNumber !== null
                                ? `#${athlete.jerseyNumber}`
                                : initials}
                            </div>

                            <div className="min-w-0">

                              <Link
                                href={rosterHref}
                                className="
                                  text-sm font-semibold
                                  text-foreground
                                  hover:text-primary
                                "
                              >
                                {athlete.displayName}
                              </Link>

                              <p className="mt-1 text-xs capitalize text-muted">
                                {athlete.rosterStatus}

                                {!athlete.isCurrentRosterAthlete
                                  ? " · Historical"
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </td>


                        {/* ATHLETE POSITIONS */}

                        <td className="px-4 py-4">

                          <div className="flex max-w-40 flex-wrap gap-1.5">

                            {athlete.positions.map(
                              (position) => (
                                <span
                                  key={position.id}
                                  title={
                                    position.isPrimary
                                      ? `${position.name} (Primary)`
                                      : position.name
                                  }
                                  className={`
                                    rounded-md border
                                    px-2 py-1
                                    text-xs font-medium
                                    ${
                                      position.isPrimary
                                        ? "border-primary/20 bg-primary/10 text-primary"
                                        : "border-border bg-background text-muted"
                                    }
                                  `}
                                >
                                  {position.abbreviation}
                                </span>
                              )
                            )}

                            {athlete.positions.length === 0 && (
                              <span className="text-xs text-muted">
                                No positions
                              </span>
                            )}
                          </div>
                        </td>


                        {/* GROUP MEMBERSHIPS */}

                        <td className="px-4 py-4">

                          <div className="flex max-w-sm flex-wrap gap-1.5">

                            {memberships.map(
                              (group) => (
                                <Link
                                  key={group.id}
                                  href={`/practice-groups/${group.id}`}
                                  title={
                                    group.isActive
                                      ? group.name
                                      : `${group.name} (Inactive)`
                                  }
                                  className={`
                                    inline-flex max-w-full
                                    items-center gap-1.5
                                    rounded-md border
                                    px-2 py-1 text-xs
                                    font-medium transition
                                    hover:underline
                                    ${
                                      group.isActive
                                        ? "border-border bg-background text-foreground"
                                        : "border-dashed border-border bg-background text-muted"
                                    }
                                  `}
                                >
                                  <span
                                    className="h-2 w-2 shrink-0 rounded-full"
                                    style={{
                                      backgroundColor:
                                        group.color,
                                    }}
                                  />

                                  <span className="break-words">
                                    {group.name}

                                    {!group.isActive
                                      ? " (Inactive)"
                                      : ""}
                                  </span>
                                </Link>
                              )
                            )}

                            {memberships.length === 0 && (
                              <span className="text-xs text-muted">
                                No current memberships
                              </span>
                            )}
                          </div>
                        </td>


                        {/* ACTIVE MEMBERSHIP COUNT */}

                        <td className="px-4 py-4">

                          <p className="text-lg font-semibold tabular-nums text-foreground">
                            {athlete.activePracticeGroupCount}
                          </p>

                          <p className="mt-0.5 text-xs text-muted">
                            {athlete.practiceGroupCount} total
                          </p>
                        </td>


                        {/* MEMBERSHIP STATUS */}

                        <td className="px-4 py-4">

                          {!athlete.isCurrentRosterAthlete ? (
                            <span
                              className="
                                inline-flex rounded-full
                                border border-border
                                bg-background px-2.5 py-1
                                text-xs font-medium text-muted
                              "
                            >
                              Historical
                            </span>

                          ) : athlete.activePracticeGroupCount === 0 ? (
                            <span
                              className="
                                inline-flex items-center
                                gap-1.5 rounded-full
                                border border-warning/20
                                bg-warning/5 px-2.5 py-1
                                text-xs font-medium text-warning
                              "
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" />

                              Unassigned
                            </span>

                          ) : athlete.activePracticeGroupCount > 1 ? (
                            <span
                              className="
                                inline-flex items-center
                                gap-1.5 rounded-full
                                border border-primary/20
                                bg-primary/5 px-2.5 py-1
                                text-xs font-medium text-primary
                              "
                            >
                              <Layers className="h-3 w-3 shrink-0" />

                              Multiple groups
                            </span>

                          ) : (
                            <span
                              className="
                                inline-flex items-center
                                gap-1.5 rounded-full
                                border border-success/20
                                bg-success/5 px-2.5 py-1
                                text-xs font-medium text-success
                              "
                            >
                              <CheckCircle2 className="h-3 w-3 shrink-0" />

                              Assigned
                            </span>
                          )}
                        </td>


                        {/* PROFILE LINK */}

                        <td className="px-5 py-4 text-right">

                          <Link
                            href={rosterHref}
                            aria-label={`View ${athlete.displayName}'s profile`}
                            className="
                              inline-flex items-center
                              justify-center gap-1.5
                              rounded-lg border border-border
                              bg-surface px-3 py-2
                              text-xs font-medium
                              text-foreground transition
                              hover:bg-background
                              hover:text-primary
                            "
                          >
                            View

                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>


          {/* TABLE FOOTER */}

          <div className="border-t border-border bg-background px-5 py-3">

            <p className="text-xs leading-relaxed text-muted">
              Memberships are resolved using current
              roster eligibility and practice group
              configuration. Historical assignments
              excluded from effective membership
              are not counted in this directory.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}