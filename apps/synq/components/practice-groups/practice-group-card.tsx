import Link from "next/link";

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Layers,
  PauseCircle,
  UserRoundCheck,
  Users,
} from "lucide-react";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  formatPracticeGroupMembershipType,
  type ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  type PracticeGroupSelectablePosition,
} from "./practice-group-form";

import {
  EditPracticeGroupDialog,
} from "./edit-practice-group-dialog";

import {
  PracticeGroupActionDialog,
} from "./practice-group-action-dialog";


// =========================================================
// COMPONENT PROPS
// =========================================================

export type PracticeGroupCardProps = {
  teamId: string;
  organizationId: string;
  teamName: string;

  group: ResolvedPracticeGroup;

  roster: readonly RosterAthlete[];

  availablePositions:
    readonly PracticeGroupSelectablePosition[];

  totalCurrentAthletes: number;

  canManage: boolean;
};


// =========================================================
// SHARED BUTTON STYLES
// =========================================================

const ICON_BUTTON_CLASS_NAME =
  "inline-flex h-9 w-9 shrink-0 items-center " +
  "justify-center rounded-lg border border-border " +
  "bg-surface text-muted transition " +
  "hover:bg-background hover:text-foreground " +
  "focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary " +
  "disabled:cursor-not-allowed disabled:opacity-50";


// =========================================================
// PRACTICE GROUP CARD
// =========================================================

export function PracticeGroupCard({
  teamId,
  organizationId,
  teamName,
  group,
  roster,
  availablePositions,
  totalCurrentAthletes,
  canManage,
}: PracticeGroupCardProps) {

  // =======================================================
  // MEMBERSHIP INFORMATION
  // =======================================================

  const MembershipIcon =
    group.membershipType === "all_roster"
      ? Users
      : group.membershipType === "position_based"
        ? Layers
        : UserRoundCheck;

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

  const selectedPositions =
    availablePositions.filter(
      (position) =>
        group.positionIds.includes(position.id)
    );

  const visibleAthletes =
    group.athletes.slice(0, 5);

  const remainingAthleteCount =
    Math.max(
      0,
      group.athleteCount -
        visibleAthletes.length
    );

  const detailHref =
    `/practice-groups/${group.id}`;


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <article
      className={`
        flex min-w-0 flex-col overflow-hidden
        rounded-xl border border-border
        bg-surface shadow-sm transition
        hover:shadow-md
        ${!group.isActive ? "opacity-80" : ""}
      `}
    >

      {/* GROUP COLOR ACCENT */}

      <div
        className="h-1 shrink-0"
        style={{
          backgroundColor: group.color,
        }}
      />


      {/* CARD HEADER */}

      <div className="space-y-4 p-5">

        <div className="flex items-start justify-between gap-3">

          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
            "
            style={{
              backgroundColor: `${group.color}15`,
              color: group.color,
            }}
          >
            <MembershipIcon className="h-5 w-5" />
          </div>

          <span
            className={`
              inline-flex items-center gap-1.5
              rounded-full border px-2.5 py-1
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


        {/* GROUP INFORMATION */}

        <div>

          <Link
            href={detailHref}
            className="
              break-words text-lg font-semibold
              text-foreground transition
              hover:text-primary
            "
          >
            {group.name}
          </Link>

          <p className="mt-1 text-xs font-medium text-muted">
            {formatPracticeGroupMembershipType(
              group.membershipType
            )}
          </p>

          <p
            className="
              mt-3 line-clamp-2 min-h-10
              text-sm leading-relaxed text-muted
            "
          >
            {group.description ||
              "No description provided."}
          </p>
        </div>


        {/* POSITION ASSIGNMENTS */}

        {group.membershipType === "position_based" && (
          <div className="flex flex-wrap gap-1.5">

            {selectedPositions.map(
              (position) => (
                <span
                  key={position.id}
                  title={position.name}
                  className="
                    rounded-md border border-border
                    bg-background px-2 py-1
                    text-xs font-medium
                    text-foreground
                  "
                >
                  {position.abbreviation}
                </span>
              )
            )}

            {selectedPositions.length === 0 && (
              <span className="text-xs text-muted">
                No available positions
              </span>
            )}
          </div>
        )}


        {/* MEMBERSHIP STATISTICS */}

        <div className="grid grid-cols-2 gap-3">

          <div className="rounded-lg border border-border bg-background p-3">

            <p className="text-xs text-muted">
              Members
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {group.athleteCount}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-3">

            <p className="text-xs text-muted">
              Roster coverage
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {coveragePercentage}%
            </p>
          </div>
        </div>


        {/* COVERAGE BAR */}

        <div className="space-y-2">

          <div
            role="progressbar"
            aria-label={`${group.name} roster coverage`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={coverageWidth}
            className="
              h-2 overflow-hidden
              rounded-full bg-border
            "
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${coverageWidth}%`,
                backgroundColor: group.color,
              }}
            />
          </div>

          <p className="text-xs text-muted">
            {group.athleteCount} of{" "}
            {totalCurrentAthletes} current athletes
          </p>
        </div>


        {/* MEMBER AVATARS */}

        <div className="flex min-h-10 items-center justify-between gap-2">

          {visibleAthletes.length > 0 ? (
            <div className="flex items-center -space-x-2">

              {visibleAthletes.map(
                (athlete) => {

                  const initials = (
                    athlete.firstName.charAt(0) +
                    athlete.lastName.charAt(0)
                  ).toUpperCase();

                  return (
                    <div
                      key={athlete.id}
                      title={athlete.displayName}
                      aria-label={athlete.displayName}
                      className="
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-full border-2
                        border-surface
                        bg-background text-xs
                        font-semibold text-foreground
                      "
                    >
                      {athlete.jerseyNumber !== null
                        ? `#${athlete.jerseyNumber}`
                        : initials}
                    </div>
                  );
                }
              )}

              {remainingAthleteCount > 0 && (
                <div
                  className="
                    flex h-9 w-9 shrink-0
                    items-center justify-center
                    rounded-full border-2
                    border-surface bg-primary/10
                    text-xs font-semibold text-primary
                  "
                >
                  +{remainingAthleteCount}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted">
              No current members
            </p>
          )}

          <Link
            href={detailHref}
            className="
              shrink-0 text-xs font-medium
              text-primary hover:underline
            "
          >
            View members
          </Link>
        </div>


        {/* SCHEDULING STATUS */}

        {group.isSchedulable ? (
          <div
            className="
              flex items-center gap-2
              rounded-lg border border-success/20
              bg-success/5 p-3
            "
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />

            <span className="text-xs font-medium text-success">
              Eligible for scheduling
            </span>
          </div>

        ) : !group.isActive ? (
          <div
            className="
              flex items-center gap-2
              rounded-lg border border-border
              bg-background p-3
            "
          >
            <PauseCircle className="h-4 w-4 shrink-0 text-muted" />

            <span className="text-xs font-medium text-muted">
              Scheduling disabled
            </span>
          </div>

        ) : (
          <div
            className="
              flex items-center gap-2
              rounded-lg border border-warning/20
              bg-warning/5 p-3
            "
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />

            <span className="text-xs font-medium text-warning">
              No eligible group members
            </span>
          </div>
        )}


        {/* HISTORICAL ASSIGNMENT WARNING */}

        {group.excludedAthleteCount > 0 && (
          <div className="flex items-start gap-2">

            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />

            <p className="text-xs leading-relaxed text-muted">
              {group.excludedAthleteCount} stored{" "}
              {group.excludedAthleteCount === 1
                ? "assignment is"
                : "assignments are"}{" "}
              excluded from current membership.
            </p>
          </div>
        )}
      </div>


      {/* CARD FOOTER */}

      <footer
        className="
          mt-auto flex flex-wrap items-center
          justify-between gap-3 border-t
          border-border bg-background px-5 py-3
        "
      >

        <Link
          href={detailHref}
          className="
            inline-flex items-center gap-1.5
            text-sm font-medium text-primary
            hover:underline
          "
        >
          View details

          <ArrowUpRight className="h-4 w-4" />
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">

            <EditPracticeGroupDialog
              teamId={teamId}
              organizationId={organizationId}
              teamName={teamName}
              group={group}
              roster={roster}
              availablePositions={availablePositions}
              iconOnly
              buttonClassName={
                ICON_BUTTON_CLASS_NAME
              }
            />

            <PracticeGroupActionDialog
              teamId={teamId}
              group={group}
              action={
                group.isActive
                  ? "deactivate"
                  : "activate"
              }
              iconOnly
              buttonClassName={
                ICON_BUTTON_CLASS_NAME
              }
            />

            <PracticeGroupActionDialog
              teamId={teamId}
              group={group}
              action="delete"
              iconOnly
              buttonClassName={
                ICON_BUTTON_CLASS_NAME +
                " hover:!text-danger"
              }
            />
          </div>
        )}
      </footer>
    </article>
  );
}