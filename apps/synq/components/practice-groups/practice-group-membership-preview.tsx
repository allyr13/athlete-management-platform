"use client";

import {
  useId,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Search,
  Users,
  UserRoundCheck,
} from "lucide-react";

import {
  formatPracticeGroupMembershipType,
} from "@repo/supabase/types/practice-groups";

import type {
  PracticeGroupFormPreview,
} from "../../lib/practice-group-form";


// =========================================================
// COMPONENT PROPS
// =========================================================

type PracticeGroupMembershipPreviewProps = {
  preview: PracticeGroupFormPreview;

  color?: string;

  isActive?: boolean;

  initiallyExpanded?: boolean;
};


// =========================================================
// MEMBERSHIP PREVIEW COMPONENT
// =========================================================

export function PracticeGroupMembershipPreview({
  preview,

  color = "#17452E",

  isActive = true,

  initiallyExpanded = true,
}: PracticeGroupMembershipPreviewProps) {

  // =======================================================
  // LOCAL STATE
  // =======================================================

  const [isExpanded, setIsExpanded] =
    useState(initiallyExpanded);

  const [search, setSearch] =
    useState("");

  const memberListId = useId();


  // =======================================================
  // MEMBERSHIP INFORMATION
  // =======================================================

  const {
    membershipType,

    athletes,

    athleteCount,

    totalCurrentAthletes,

    coveragePercentage,

    selectedPositionCount,

    selectedAthleteCount,

    excludedAthleteCount,

    invalidPositionIds,

    isEmpty,

    isValid,
  } = preview;

  const isSchedulable =
    isActive &&
    !isEmpty &&
    isValid;

  const athletesOutsideGroup =
    Math.max(
      0,
      totalCurrentAthletes -
        athleteCount
    );


  // =======================================================
  // MEMBERSHIP ICON
  // =======================================================

  const MembershipIcon =
    membershipType === "all_roster"
      ? Users
      : membershipType === "position_based"
        ? Layers
        : UserRoundCheck;


  // =======================================================
  // FILTER MEMBERS
  // =======================================================

  const filteredAthletes = useMemo(() => {
    const normalizedSearch =
      search.trim().toLowerCase();

    if (!normalizedSearch) {
      return athletes;
    }

    return athletes.filter(
      (athlete) => {
        const searchableText = [
          athlete.displayName,

          athlete.firstName,

          athlete.lastName,

          athlete.preferredName ?? "",

          athlete.jerseyNumber ?? "",

          ...athlete.positions.map(
            (position) =>
              `${position.name} ${position.abbreviation}`
          ),
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          normalizedSearch
        );
      }
    );

  }, [
    athletes,
    search,
  ]);


  // =======================================================
  // MEMBERSHIP DESCRIPTION
  // =======================================================

  const membershipDescription =
    membershipType === "all_roster"
      ? "Automatically includes all current roster athletes."
      : membershipType === "position_based"
        ? `Automatically includes athletes matching any of the ${selectedPositionCount} selected positions.`
        : `Includes ${selectedAthleteCount} explicitly selected athletes.`;


  // =======================================================
  // COVERAGE WIDTH
  // =======================================================

  const coverageWidth =
    Math.min(
      100,
      Math.max(
        0,
        coveragePercentage
      )
    );

  const safeColor =
    /^#[0-9A-Fa-f]{6}$/.test(color)
      ? color
      : "#17452E";


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      className="
        overflow-hidden rounded-xl
        border border-border bg-surface
      "
    >

      {/* =================================================
          GROUP COLOR ACCENT
      ================================================= */}

      <div
        className="h-1"
        style={{
          backgroundColor: safeColor,
        }}
      />


      {/* =================================================
          PREVIEW HEADER
      ================================================= */}

      <div className="space-y-5 p-4 sm:p-5">

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">

            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-lg bg-primary/10
              "
            >
              <MembershipIcon
                className="h-5 w-5 text-primary"
              />
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">
                Membership preview
              </h3>

              <p className="mt-1 text-xs text-muted">
                {formatPracticeGroupMembershipType(
                  membershipType
                )}
              </p>
            </div>
          </div>

          <span
            className="
              shrink-0 rounded-full
              border border-border
              bg-background px-2.5 py-1
              text-xs font-medium text-muted
            "
          >
            Live preview
          </span>
        </div>

        <p className="text-sm leading-relaxed text-muted">
          {membershipDescription}
        </p>


        {/* ===============================================
            MEMBERSHIP STATISTICS
        =============================================== */}

        <div className="grid grid-cols-3 gap-2 sm:gap-3">

          <div className="min-w-0 rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted">
              Members
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {athleteCount}
            </p>
          </div>

          <div className="min-w-0 rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted">
              Current roster
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {totalCurrentAthletes}
            </p>
          </div>

          <div className="min-w-0 rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted">
              Coverage
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {coveragePercentage}%
            </p>
          </div>
        </div>


        {/* ===============================================
            ROSTER COVERAGE
        =============================================== */}

        <div className="space-y-2">

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-foreground">
              Roster coverage
            </span>

            <span className="text-xs tabular-nums text-muted">
              {athleteCount} of {totalCurrentAthletes}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Practice group roster coverage"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={coverageWidth}
            className="
              h-2.5 overflow-hidden
              rounded-full bg-border
            "
          >
            <div
              className="
                h-full rounded-full
                transition-all duration-300
              "
              style={{
                width: `${coverageWidth}%`,

                backgroundColor: safeColor,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">

            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: safeColor,
                }}
              />

              <span className="text-xs text-muted">
                {athleteCount} included
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-border" />

              <span className="text-xs text-muted">
                {athletesOutsideGroup} not included
              </span>
            </div>
          </div>
        </div>


        {/* ===============================================
            SCHEDULING ELIGIBILITY
        =============================================== */}

        {isSchedulable ? (
          <div className="flex items-start gap-3 rounded-lg border border-success/20 bg-success/5 p-3">

            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />

            <div>
              <p className="text-sm font-medium text-success">
                Eligible for scheduling
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                Once saved, this active group can
                be selected when scheduling practices.
                Athlete availability must still
                be evaluated separately.
              </p>
            </div>
          </div>

        ) : !isActive ? (
          <div className="flex items-start gap-3 rounded-lg border border-border bg-background p-3">

            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

            <div>
              <p className="text-sm font-medium text-foreground">
                Inactive group
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                This group must be activated
                before it can be used for scheduling.
              </p>
            </div>
          </div>

        ) : isEmpty ? (
          <div className="flex items-start gap-3 rounded-lg border border-warning/20 bg-warning/5 p-3">

            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

            <div>
              <p className="text-sm font-medium text-warning">
                No current group members
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                This group cannot be used for
                scheduling until it contains at
                least one eligible athlete.
              </p>
            </div>
          </div>

        ) : (
          <div className="flex items-start gap-3 rounded-lg border border-warning/20 bg-warning/5 p-3">

            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

            <div>
              <p className="text-sm font-medium text-warning">
                Configuration incomplete
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                Complete the required form fields
                and resolve validation issues
                before saving this group.
              </p>
            </div>
          </div>
        )}


        {/* ===============================================
            ASSIGNMENT WARNINGS
        =============================================== */}

        {(
          excludedAthleteCount > 0 ||
          invalidPositionIds.length > 0
        ) && (
          <div className="flex items-start gap-3 rounded-lg border border-warning/20 bg-warning/5 p-3">

            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

            <div className="space-y-1">

              <p className="text-sm font-medium text-foreground">
                Unavailable assignments
              </p>

              {excludedAthleteCount > 0 && (
                <p className="text-xs text-muted">
                  {excludedAthleteCount} selected{" "}
                  {excludedAthleteCount === 1
                    ? "athlete is"
                    : "athletes are"}{" "}
                  not eligible for current membership.
                </p>
              )}

              {invalidPositionIds.length > 0 && (
                <p className="text-xs text-muted">
                  {invalidPositionIds.length} selected{" "}
                  {invalidPositionIds.length === 1
                    ? "position is"
                    : "positions are"}{" "}
                  no longer available.
                </p>
              )}

              <p className="text-xs text-muted">
                Review these assignments before
                submitting the form.
              </p>
            </div>
          </div>
        )}
      </div>


      {/* =================================================
          EXPANDABLE MEMBER DIRECTORY HEADER
      ================================================= */}

      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={memberListId}
        onClick={() =>
          setIsExpanded(
            (current) => !current
          )
        }
        className="
          flex w-full items-center
          justify-between gap-3
          border-t border-border
          bg-background px-4 py-3
          text-left transition
          hover:bg-primary/5
          sm:px-5
        "
      >
        <div className="flex items-center gap-2">

          <Users className="h-4 w-4 text-muted" />

          <span className="text-sm font-medium text-foreground">
            Resolved group members
          </span>

          <span
            className="
              rounded-full border border-border
              bg-surface px-2 py-0.5
              text-xs tabular-nums text-muted
            "
          >
            {athleteCount}
          </span>
        </div>

        {isExpanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-muted" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
        )}
      </button>


      {/* =================================================
          MEMBER DIRECTORY
      ================================================= */}

      <div
        id={memberListId}
        hidden={!isExpanded}
      >

        {athleteCount === 0 ? (

          /* =============================================
              EMPTY MEMBERSHIP
          ============================================= */

          <div className="px-5 py-8 text-center">

            <div
              className="
                mx-auto flex h-12 w-12
                items-center justify-center
                rounded-xl bg-background
              "
            >
              <Users className="h-6 w-6 text-muted" />
            </div>

            <h4 className="mt-3 text-sm font-semibold text-foreground">
              No athletes in this group
            </h4>

            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
              {totalCurrentAthletes === 0
                ? "Add athletes to the team roster to populate practice groups."
                : membershipType === "position_based"
                  ? "Select positions that match current roster athletes."
                  : membershipType === "manual"
                    ? "Select athletes to populate this group."
                    : "No eligible roster athletes are currently available."}
            </p>
          </div>

        ) : (

          <div>

            {/* ===========================================
                MEMBER SEARCH
            =========================================== */}

            {athleteCount >= 8 && (
              <div className="border-t border-border p-3 sm:px-5">

                <div className="relative">

                  <Search
                    className="
                      pointer-events-none absolute
                      left-3 top-1/2 h-4 w-4
                      -translate-y-1/2 text-muted
                    "
                  />

                  <input
                    type="search"
                    aria-label="Search group members"
                    value={search}
                    onChange={(event) =>
                      setSearch(
                        event.target.value
                      )
                    }
                    placeholder="Search group members..."
                    className="
                      w-full rounded-lg
                      border border-border
                      bg-surface py-2 pl-9 pr-3
                      text-sm text-foreground
                      outline-none
                      placeholder:text-muted
                      focus:border-primary
                      focus:ring-2
                      focus:ring-primary/20
                    "
                  />
                </div>

                <p className="mt-2 text-xs text-muted">
                  Showing {filteredAthletes.length} of{" "}
                  {athleteCount} members
                </p>
              </div>
            )}


            {/* ===========================================
                ATHLETE LIST
            =========================================== */}

            <div className="max-h-80 overflow-y-auto">

              {filteredAthletes.length === 0 ? (
                <div className="border-t border-border p-6 text-center">

                  <Search className="mx-auto h-5 w-5 text-muted" />

                  <p className="mt-2 text-sm font-medium text-foreground">
                    No matching members
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setSearch("")
                    }
                    className="
                      mt-2 text-xs font-medium
                      text-primary hover:underline
                    "
                  >
                    Clear search
                  </button>
                </div>

              ) : (
                <div className="divide-y divide-border border-t border-border">

                  {filteredAthletes.map(
                    (athlete) => {

                      const initials = (
                        athlete.firstName.charAt(0) +
                        athlete.lastName.charAt(0)
                      ).toUpperCase();

                      return (
                        <div
                          key={athlete.id}
                          className="
                            flex items-center
                            gap-3 px-4 py-3
                            sm:px-5
                          "
                        >

                          {/* JERSEY NUMBER */}

                          <div
                            className="
                              flex h-10 w-10 shrink-0
                              items-center justify-center
                              rounded-lg bg-background
                              text-sm font-semibold
                              text-foreground
                            "
                          >
                            {athlete.jerseyNumber !== null
                              ? `#${athlete.jerseyNumber}`
                              : initials}
                          </div>


                          {/* ATHLETE INFORMATION */}

                          <div className="min-w-0 flex-1">

                            <p className="truncate text-sm font-medium text-foreground">
                              {athlete.displayName}
                            </p>

                            <div className="mt-1 flex flex-wrap gap-1">

                              {athlete.positions.length > 0 ? (

                                athlete.positions.map(
                                  (position) => (
                                    <span
                                      key={position.id}
                                      title={
                                        position.isPrimary
                                          ? `${position.name} — Primary position`
                                          : position.name
                                      }
                                      className={`
                                        rounded-md px-1.5
                                        py-0.5 text-xs
                                        font-medium
                                        ${
                                          position.isPrimary
                                            ? "bg-primary/10 text-primary"
                                            : "bg-background text-muted"
                                        }
                                      `}
                                    >
                                      {position.abbreviation}
                                    </span>
                                  )
                                )

                              ) : (
                                <span className="text-xs text-muted">
                                  No positions assigned
                                </span>
                              )}
                            </div>
                          </div>


                          {/* MEMBERSHIP INDICATOR */}

                          <CheckCircle2
                            aria-label="Included in group"
                            className="
                              h-4 w-4 shrink-0
                              text-success
                            "
                          />
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>


      {/* =================================================
          PREVIEW FOOTER
      ================================================= */}

      <div
        className="
          border-t border-border
          bg-background px-4 py-3
          sm:px-5
        "
      >
        <p className="text-xs leading-relaxed text-muted">
          Membership is calculated from the current
          roster and selected criteria. Changes are
          not persisted until the group is saved.
        </p>
      </div>
    </section>
  );
}