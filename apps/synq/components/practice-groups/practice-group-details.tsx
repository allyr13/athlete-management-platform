"use client";

import Link from "next/link";

import {
  useMemo,
  useState,
} from "react";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  PauseCircle,
  Search,
  Settings2,
  UserRoundCheck,
  Users,
} from "lucide-react";

import {
  formatPracticeGroupMembershipType,
  getPracticeGroupMembershipDescription,
} from "@repo/supabase/types/practice-groups";

import type {
  SynQPracticeGroupContext,
  PracticeGroupRosterAthlete,
} from "../../lib/practice-groups";

import {
  EditPracticeGroupDialog,
} from "./edit-practice-group-dialog";

import {
  PracticeGroupActionDialog,
} from "./practice-group-action-dialog";


// =========================================================
// COMPONENT TYPES
// =========================================================

type PracticeGroupDetailsProps = {
  context: SynQPracticeGroupContext;
};

type MembershipView =
  | "members"
  | "nonmembers"
  | "excluded";


// =========================================================
// DATE FORMATTING
// =========================================================

function formatTimestamp(
  timestamp: string,
  timezone: string
): string {

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: timezone,
    }
  ).format(date);
}


// =========================================================
// STATISTIC CARD
// =========================================================

type StatisticCardProps = {
  label: string;
  value: number | string;
  description: string;
};

function StatisticCard({
  label,
  value,
  description,
}: StatisticCardProps) {

  return (
    <div
      className="
        min-w-0 rounded-xl border
        border-border bg-surface
        p-5 shadow-sm
      "
    >
      <p className="text-sm font-medium text-muted">
        {label}
      </p>

      <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">
        {value}
      </p>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}


// =========================================================
// ATHLETE TABLE
// =========================================================

type AthleteTableProps = {
  athletes: readonly PracticeGroupRosterAthlete[];

  view: "members" | "nonmembers";
};

function AthleteTable({
  athletes,
  view,
}: AthleteTableProps) {

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">

      <div className="overflow-x-auto">

        <table className="w-full min-w-[650px] text-left">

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
                Roster status
              </th>

              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-muted"
              >
                Active groups
              </th>

              <th
                scope="col"
                className="px-5 py-3 text-right text-xs font-semibold text-muted"
              >
                Profile
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">

            {athletes.map((athlete) => {

              const initials = (
                athlete.firstName.charAt(0) +
                athlete.lastName.charAt(0)
              ).toUpperCase();

              return (
                <tr
                  key={athlete.id}
                  className="transition hover:bg-background/50"
                >

                  {/* ATHLETE IDENTITY */}

                  <td className="px-5 py-4">

                    <div className="flex items-center gap-3">

                      <div
                        className="
                          flex h-10 w-10 shrink-0
                          items-center justify-center
                          rounded-full bg-primary/10
                          text-xs font-semibold
                          text-primary
                        "
                      >
                        {athlete.jerseyNumber !== null
                          ? `#${athlete.jerseyNumber}`
                          : initials}
                      </div>

                      <Link
                        href={`/roster/${athlete.id}`}
                        className="
                          text-sm font-semibold
                          text-foreground
                          hover:text-primary
                        "
                      >
                        {athlete.displayName}
                      </Link>
                    </div>
                  </td>


                  {/* POSITIONS */}

                  <td className="px-4 py-4">

                    <div className="flex flex-wrap gap-1.5">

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
                              px-2 py-1 text-xs
                              font-medium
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


                  {/* ROSTER STATUS */}

                  <td className="px-4 py-4">

                    <span
                      className={`
                        inline-flex rounded-full
                        border px-2.5 py-1
                        text-xs font-medium capitalize
                        ${
                          athlete.rosterStatus === "active"
                            ? "border-success/20 bg-success/5 text-success"
                            : "border-border bg-background text-muted"
                        }
                      `}
                    >
                      {athlete.rosterStatus}
                    </span>
                  </td>


                  {/* ACTIVE MEMBERSHIP COUNT */}

                  <td className="px-4 py-4">

                    <p className="text-sm font-semibold tabular-nums text-foreground">
                      {athlete.activePracticeGroupCount}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {athlete.practiceGroupCount} total
                    </p>
                  </td>


                  {/* PROFILE LINK */}

                  <td className="px-5 py-4 text-right">

                    <Link
                      href={`/roster/${athlete.id}`}
                      aria-label={`View ${athlete.displayName}'s profile`}
                      className="
                        inline-flex items-center
                        gap-1.5 rounded-lg
                        border border-border
                        bg-surface px-3 py-2
                        text-xs font-medium
                        text-foreground
                        transition hover:bg-background
                        hover:text-primary
                      "
                    >
                      View

                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-border bg-background px-5 py-3">

        <p className="text-xs text-muted">
          {view === "members"
            ? "These athletes are included in the group's effective membership."
            : "These current roster athletes are not included in this practice group."}
        </p>
      </div>
    </div>
  );
}


// =========================================================
// PRACTICE GROUP DETAILS
// =========================================================

export function PracticeGroupDetails({
  context,
}: PracticeGroupDetailsProps) {

  const {
    organization,
    team,
    group,
    roster,
    currentRoster,
    availablePositions,
    selectedPositions,
    members,
    nonMembers,
    excludedAthletes,
    unresolvedExcludedIds,
    permissions,
  } = context;


  // =======================================================
  // LOCAL STATE
  // =======================================================

  const [view, setView] =
    useState<MembershipView>("members");

  const [search, setSearch] =
    useState("");


  // =======================================================
  // GROUP STATISTICS
  // =======================================================

  const totalCurrentAthletes =
    currentRoster.length;

  const coveragePercentage =
    totalCurrentAthletes > 0
      ? Math.round(
          (group.athleteCount /
            totalCurrentAthletes) * 100
        )
      : 0;

  const coverageWidth = Math.min(
    100,
    Math.max(0, coveragePercentage)
  );

  const MembershipIcon =
    group.membershipType === "all_roster"
      ? Users
      : group.membershipType === "position_based"
        ? Layers
        : UserRoundCheck;


  // =======================================================
  // MEMBERSHIP SEARCH
  // =======================================================

  const filteredAthletes = useMemo(() => {

    const source =
      view === "members"
        ? members
        : view === "nonmembers"
          ? nonMembers
          : [];

    const normalizedSearch =
      search.trim().toLowerCase();

    return source.filter((athlete) => {

      if (!normalizedSearch) {
        return true;
      }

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

      return searchableText.includes(
        normalizedSearch
      );
    });

  }, [
    view,
    search,
    members,
    nonMembers,
  ]);


  // =======================================================
  // CHANGE MEMBERSHIP VIEW
  // =======================================================

  function changeView(
    nextView: MembershipView
  ): void {

    setView(nextView);

    setSearch("");
  }


  // =======================================================
  // MEMBERSHIP TABS
  // =======================================================

  const membershipTabs: {
    value: MembershipView;
    label: string;
    count: number;
  }[] = [
    {
      value: "members",
      label: "Members",
      count: members.length,
    },
    {
      value: "nonmembers",
      label: "Nonmembers",
      count: nonMembers.length,
    },
    {
      value: "excluded",
      label: "Excluded assignments",
      count: group.excludedAthleteCount,
    },
  ];


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main className="min-w-0 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      <div className="mx-auto max-w-[1600px] space-y-8">

        {/* =================================================
            BACK NAVIGATION
        ================================================= */}

        <Link
          href="/practice-groups"
          className="
            inline-flex items-center gap-2
            text-sm font-medium text-muted
            transition hover:text-primary
          "
        >
          <ArrowLeft className="h-4 w-4" />

          Back to practice groups
        </Link>


        {/* =================================================
            GROUP HEADER
        ================================================= */}

        <section
          className="
            overflow-hidden rounded-xl
            border border-border
            bg-surface shadow-sm
          "
        >

          <div
            className="h-1.5"
            style={{
              backgroundColor: group.color,
            }}
          />

          <div className="space-y-5 p-5 sm:p-6">

            <div className="flex flex-wrap items-start justify-between gap-5">

              <div className="flex min-w-0 items-start gap-4">

                <div
                  className="
                    flex h-14 w-14 shrink-0
                    items-center justify-center
                    rounded-xl
                  "
                  style={{
                    backgroundColor: `${group.color}15`,
                    color: group.color,
                  }}
                >
                  <MembershipIcon className="h-7 w-7" />
                </div>

                <div className="min-w-0">

                  <div className="flex flex-wrap items-center gap-3">

                    <h1 className="break-words text-2xl font-semibold text-foreground sm:text-3xl">
                      {group.name}
                    </h1>

                    <span
                      className={`
                        inline-flex items-center
                        gap-1.5 rounded-full
                        border px-2.5 py-1
                        text-xs font-medium
                        ${
                          group.isActive
                            ? "border-success/20 bg-success/5 text-success"
                            : "border-border bg-background text-muted"
                        }
                      `}
                    >
                      <span
                        className={`
                          h-1.5 w-1.5 rounded-full
                          ${
                            group.isActive
                              ? "bg-success"
                              : "bg-muted"
                          }
                        `}
                      />

                      {group.isActive
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-muted">
                    {team.name}
                    {" · "}
                    {formatPracticeGroupMembershipType(
                      group.membershipType
                    )}
                  </p>

                  <p className="mt-3 max-w-2xl whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                    {group.description ||
                      "No description provided."}
                  </p>
                </div>
              </div>


              {/* MANAGEMENT ACTIONS */}

              <div className="flex flex-wrap items-center gap-2">

                {permissions.canEdit && (
                  <EditPracticeGroupDialog
                    teamId={team.id}
                    organizationId={organization.id}
                    teamName={team.name}
                    group={group}
                    roster={roster}
                    availablePositions={availablePositions}
                  />
                )}

                {permissions.canActivate &&
                  !group.isActive && (
                    <PracticeGroupActionDialog
                      teamId={team.id}
                      group={group}
                      action="activate"
                    />
                  )}

                {permissions.canDeactivate &&
                  group.isActive && (
                    <PracticeGroupActionDialog
                      teamId={team.id}
                      group={group}
                      action="deactivate"
                    />
                  )}

                {permissions.canDelete && (
                  <PracticeGroupActionDialog
                    teamId={team.id}
                    group={group}
                    action="delete"
                    redirectAfterDelete="/practice-groups"
                  />
                )}
              </div>
            </div>


            {/* SCHEDULING STATUS */}

            <div className="border-t border-border pt-4">

              {group.isSchedulable ? (
                <div className="flex items-start gap-3">

                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />

                  <div>
                    <p className="text-sm font-medium text-success">
                      Eligible for scheduling
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      This group is active and contains
                      eligible athletes. Individual
                      availability must still be evaluated.
                    </p>
                  </div>
                </div>

              ) : !group.isActive ? (
                <div className="flex items-start gap-3">

                  <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Scheduling disabled
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      This group is inactive and cannot
                      be selected for new scheduling
                      operations.
                    </p>
                  </div>
                </div>

              ) : (
                <div className="flex items-start gap-3">

                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

                  <div>
                    <p className="text-sm font-medium text-warning">
                      No eligible group members
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      Add eligible athletes or update
                      the membership configuration
                      before scheduling this group.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>


        {/* =================================================
            GROUP STATISTICS
        ================================================= */}

        <section
          aria-label="Practice group statistics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >

          <StatisticCard
            label="Group members"
            value={group.athleteCount}
            description="Current eligible athletes"
          />

          <StatisticCard
            label="Nonmembers"
            value={nonMembers.length}
            description="Current athletes outside this group"
          />

          <StatisticCard
            label="Roster coverage"
            value={`${coveragePercentage}%`}
            description={`Of ${totalCurrentAthletes} current athletes`}
          />

          <StatisticCard
            label="Excluded assignments"
            value={group.excludedAthleteCount}
            description="Stored assignments outside effective membership"
          />
        </section>


        {/* =================================================
            CONFIGURATION AND COVERAGE
        ================================================= */}

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

          {/* GROUP CONFIGURATION */}

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">

            <div className="flex items-center gap-2">

              <Settings2 className="h-5 w-5 text-primary" />

              <h2 className="text-base font-semibold text-foreground">
                Group configuration
              </h2>
            </div>

            <dl className="mt-5 space-y-4">

              <div className="flex items-start justify-between gap-4">

                <dt className="text-sm text-muted">
                  Membership type
                </dt>

                <dd className="text-right text-sm font-medium text-foreground">
                  {formatPracticeGroupMembershipType(
                    group.membershipType
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">

                <dt className="text-sm text-muted">
                  Group color
                </dt>

                <dd className="flex items-center gap-2">

                  <span
                    className="h-5 w-5 rounded-md border border-border"
                    style={{
                      backgroundColor: group.color,
                    }}
                  />

                  <span className="font-mono text-xs text-foreground">
                    {group.color}
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">

                <dt className="text-sm text-muted">
                  Display order
                </dt>

                <dd className="text-sm font-medium tabular-nums text-foreground">
                  {group.sortOrder}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">

                <dt className="text-sm text-muted">
                  Created
                </dt>

                <dd className="text-sm text-foreground">
                  {formatTimestamp(
                    group.createdAt,
                    organization.timezone
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">

                <dt className="text-sm text-muted">
                  Last updated
                </dt>

                <dd className="text-sm text-foreground">
                  {formatTimestamp(
                    group.updatedAt,
                    organization.timezone
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-5 rounded-lg border border-border bg-background p-4">

              <p className="text-xs font-semibold text-foreground">
                Membership behavior
              </p>

              <p className="mt-2 text-xs leading-relaxed text-muted">
                {getPracticeGroupMembershipDescription(
                  group.membershipType
                )}
              </p>
            </div>
          </div>


          {/* MEMBERSHIP COVERAGE */}

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">

            <div className="flex items-center gap-2">

              <Users className="h-5 w-5 text-primary" />

              <h2 className="text-base font-semibold text-foreground">
                Membership coverage
              </h2>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3">

              <div>
                <p className="text-sm text-muted">
                  Current roster included
                </p>

                <p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
                  {group.athleteCount}

                  <span className="text-lg font-normal text-muted">
                    {" / "}
                    {totalCurrentAthletes}
                  </span>
                </p>
              </div>

              <p className="text-2xl font-semibold tabular-nums text-foreground">
                {coveragePercentage}%
              </p>
            </div>

            <div
              role="progressbar"
              aria-label="Practice group roster coverage"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={coverageWidth}
              className="mt-4 h-3 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${coverageWidth}%`,
                  backgroundColor: group.color,
                }}
              />
            </div>

            <div className="mt-3 flex flex-wrap justify-between gap-3">

              <div className="flex items-center gap-2">

                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: group.color,
                  }}
                />

                <span className="text-xs text-muted">
                  {group.athleteCount} included
                </span>
              </div>

              <div className="flex items-center gap-2">

                <span className="h-2.5 w-2.5 rounded-full bg-border" />

                <span className="text-xs text-muted">
                  {nonMembers.length} not included
                </span>
              </div>
            </div>


            {/* POSITION-BASED CONFIGURATION */}

            {group.membershipType === "position_based" && (
              <div className="mt-5 border-t border-border pt-4">

                <h3 className="text-sm font-semibold text-foreground">
                  Configured positions
                </h3>

                <div className="mt-3 flex flex-wrap gap-2">

                  {selectedPositions.map(
                    (position) => (
                      <span
                        key={position.id}
                        className="
                          inline-flex items-center
                          gap-2 rounded-lg border
                          border-border bg-background
                          px-3 py-2 text-xs
                          text-foreground
                        "
                      >
                        <span className="font-semibold">
                          {position.abbreviation}
                        </span>

                        <span className="text-muted">
                          {position.name}
                        </span>
                      </span>
                    )
                  )}

                  {selectedPositions.length === 0 && (
                    <p className="text-xs text-muted">
                      No available configured positions.
                    </p>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Athletes qualify when any of their
                  assigned positions matches a
                  configured position, including
                  secondary positions.
                </p>
              </div>
            )}


            {/* FULL ROSTER CONFIGURATION */}

            {group.membershipType === "all_roster" && (
              <div className="mt-5 border-t border-border pt-4">

                <h3 className="text-sm font-semibold text-foreground">
                  Dynamic full-roster membership
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-muted">
                  All eligible current roster athletes
                  are included automatically. Membership
                  updates as the roster changes.
                </p>
              </div>
            )}


            {/* MANUAL CONFIGURATION */}

            {group.membershipType === "manual" && (
              <div className="mt-5 border-t border-border pt-4">

                <h3 className="text-sm font-semibold text-foreground">
                  Manual athlete assignments
                </h3>

                <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                  {group.teamAthleteIds.length}
                </p>

                <p className="mt-1 text-xs text-muted">
                  Stored athlete assignments
                </p>

                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Membership is controlled through
                  explicit athlete selections.
                  Ineligible stored assignments are
                  excluded from current membership.
                </p>
              </div>
            )}
          </div>
        </section>


        {/* =================================================
            HISTORICAL ASSIGNMENT WARNING
        ================================================= */}

        {group.excludedAthleteCount > 0 && (
          <section
            className="
              flex items-start gap-3
              rounded-xl border
              border-warning/20
              bg-warning/5 p-4
            "
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Excluded stored assignments
              </h2>

              <p className="mt-1 text-sm leading-relaxed text-muted">
                {group.excludedAthleteCount} stored{" "}
                {group.excludedAthleteCount === 1
                  ? "assignment is"
                  : "assignments are"}{" "}
                excluded from effective membership.
                These assignments will not be included
                in scheduling participant lists.
              </p>

              <button
                type="button"
                onClick={() =>
                  changeView("excluded")
                }
                className="mt-3 text-sm font-medium text-primary hover:underline"
              >
                Review excluded assignments
              </button>
            </div>
          </section>
        )}


        {/* =================================================
            MEMBERSHIP DIRECTORY
        ================================================= */}

        <section className="space-y-5">

          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Group membership
            </h2>

            <p className="mt-1 text-sm text-muted">
              Review current members, nonmembers,
              and excluded stored assignments.
            </p>
          </div>


          {/* MEMBERSHIP FILTERS */}

          <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">

            <div
              role="group"
              aria-label="Membership view"
              className="
                flex flex-wrap items-center
                gap-1 rounded-lg
                bg-background p-1 sm:w-fit
              "
            >
              {membershipTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={view === tab.value}
                  onClick={() =>
                    changeView(tab.value)
                  }
                  className={`
                    inline-flex flex-1
                    items-center justify-center
                    gap-2 rounded-md px-3 py-2
                    text-sm font-medium
                    transition sm:flex-none
                    ${
                      view === tab.value
                        ? "bg-surface text-primary shadow-sm"
                        : "text-muted hover:text-foreground"
                    }
                  `}
                >
                  {tab.label}

                  <span className="rounded-full bg-border/50 px-1.5 py-0.5 text-xs tabular-nums">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>


            {/* SEARCH */}

            {view !== "excluded" && (
              <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="relative w-full sm:max-w-sm">

                  <Search
                    className="
                      pointer-events-none absolute
                      left-3 top-1/2 h-4 w-4
                      -translate-y-1/2 text-muted
                    "
                  />

                  <input
                    type="search"
                    aria-label="Search group athletes"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search name, number, position..."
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

                <p
                  aria-live="polite"
                  className="text-sm text-muted"
                >
                  {filteredAthletes.length}{" "}
                  {filteredAthletes.length === 1
                    ? "athlete"
                    : "athletes"}
                </p>
              </div>
            )}
          </div>


          {/* CURRENT MEMBERS AND NONMEMBERS */}

          {view !== "excluded" && (
            filteredAthletes.length > 0 ? (
              <AthleteTable
                athletes={filteredAthletes}
                view={view}
              />

            ) : (
              <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">

                <Users className="mx-auto h-9 w-9 text-muted" />

                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {search.trim()
                    ? "No matching athletes"
                    : view === "members"
                      ? "No current members"
                      : "No current nonmembers"}
                </h3>

                <p className="mt-2 text-sm text-muted">
                  {search.trim()
                    ? "Try adjusting your search."
                    : view === "members"
                      ? "No eligible athletes currently belong to this group."
                      : "All current roster athletes are included in this group."}
                </p>

                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="mt-4 text-sm font-medium text-primary hover:underline"
                  >
                    Clear search
                  </button>
                )}
              </div>
            )
          )}


          {/* EXCLUDED ASSIGNMENTS */}

          {view === "excluded" && (
            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">

              {group.excludedAthleteCount === 0 ? (
                <div className="px-6 py-12 text-center">

                  <CheckCircle2 className="mx-auto h-9 w-9 text-success" />

                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    No excluded assignments
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    No stored athlete assignments are
                    excluded from effective membership.
                  </p>
                </div>

              ) : (
                <>

                  <div className="border-b border-border bg-background p-5">

                    <h3 className="text-sm font-semibold text-foreground">
                      Historical and ineligible assignments
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      These stored assignments are
                      preserved until the group is
                      updated or deleted, but they
                      do not contribute to current
                      membership.
                    </p>
                  </div>

                  <div className="divide-y divide-border">

                    {excludedAthletes.map(
                      (athlete) => (
                        <div
                          key={athlete.id}
                          className="flex flex-wrap items-center justify-between gap-3 p-5"
                        >
                          <div>

                            <Link
                              href={`/roster/${athlete.id}`}
                              className="text-sm font-semibold text-foreground hover:text-primary"
                            >
                              {athlete.displayName}
                            </Link>

                            <p className="mt-1 text-xs capitalize text-muted">
                              Roster status:{" "}
                              {athlete.rosterStatus}
                            </p>
                          </div>

                          <span className="rounded-full border border-warning/20 bg-warning/5 px-2.5 py-1 text-xs font-medium text-warning">
                            Excluded
                          </span>
                        </div>
                      )
                    )}

                    {unresolvedExcludedIds.map(
                      (athleteId) => (
                        <div
                          key={athleteId}
                          className="space-y-2 p-5"
                        >
                          <p className="text-sm font-medium text-foreground">
                            Unresolved athlete assignment
                          </p>

                          <p className="break-all font-mono text-xs text-muted">
                            {athleteId}
                          </p>

                          <p className="text-xs text-muted">
                            No matching roster record
                            is available in this context.
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </section>


        {/* =================================================
            FUTURE GROUP AVAILABILITY
        ================================================= */}

        <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">

          <div className="flex flex-wrap items-start justify-between gap-4">

            <div className="flex items-start gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">

                <CalendarDays className="h-5 w-5 text-primary" />
              </div>

              <div>

                <h2 className="text-base font-semibold text-foreground">
                  Group availability
                </h2>

                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
                  Review shared availability across
                  group members using academic
                  commitments and individual
                  availability rules.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-muted">

              <Clock className="h-3.5 w-3.5" />

              Coming soon
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}