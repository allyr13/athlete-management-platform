import {
  MapPin,
  Star,
  Info,
  LockKeyhole,
  AlertTriangle,
} from "lucide-react";

import type {
  RosterAthlete,
  RosterPosition,
} from "@repo/supabase/types/athletes";

import {
  canModifyAthletePositions,
} from "../../lib/position-validation";

import {
  ManagePositionsDialog,
} from "./manage-positions-dialog";

// =========================================================
// TYPES
// =========================================================

type AvailablePosition = {
  id: string;
  name: string;
  abbreviation: string;
  description: string | null;
  sort_order: number;
};

type AthletePositionsProps = {
  athlete: RosterAthlete;
  teamId: string;
  teamName: string;
  availablePositions: AvailablePosition[];
  canManagePositions: boolean;
};

// =========================================================
// POSITION CARD
// =========================================================

function PositionCard({
  position,
  isAvailable,
}: {
  position: RosterPosition;
  isAvailable: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border p-3 ${
        position.isPrimary
          ? "border-primary/30 bg-primary-soft"
          : "border-border bg-surface"
      }`}
    >
      <div
        className={`flex h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 text-sm font-semibold ${
          position.isPrimary
            ? "bg-primary text-primary-foreground"
            : "bg-primary-soft text-primary"
        }`}
      >
        {position.abbreviation}
      </div>

      <div className="min-w-0 flex-1">

        <p className="text-sm font-semibold">
          {position.name}
        </p>

        <p className="mt-0.5 text-xs text-muted">
          {position.isPrimary
            ? "Primary position"
            : "Secondary position"}
        </p>

        {!isAvailable && (
          <p className="mt-1 text-xs text-warning">
            Position no longer available
          </p>
        )}

      </div>

      {position.isPrimary && (
        <Star
          aria-label="Primary position"
          className="h-5 w-5 shrink-0 fill-secondary text-secondary"
        />
      )}

      {!isAvailable && (
        <AlertTriangle
          aria-label="Unavailable position"
          className="h-4 w-4 shrink-0 text-warning"
        />
      )}

    </div>
  );
}

// =========================================================
// ATHLETE POSITIONS
// =========================================================

export function AthletePositions({
  athlete,
  teamId,
  teamName,
  availablePositions,
  canManagePositions,
}: AthletePositionsProps) {

  const primaryPosition =
    athlete.positions.find(
      (position) => position.isPrimary
    );

  const secondaryPositions =
    athlete.positions
      .filter(
        (position) => !position.isPrimary
      )
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder ||
          a.name.localeCompare(b.name)
      );

  const positionCount =
    athlete.positions.length;

  const isEligible =
    canModifyAthletePositions(
      athlete.rosterStatus,
      athlete.isAthleteActive
    );

  const canEdit =
    canManagePositions && isEligible;

  const availablePositionIds = new Set(
    availablePositions.map(
      (position) => position.id
    )
  );

  const hasUnavailablePositions =
    athlete.positions.some(
      (position) =>
        !availablePositionIds.has(
          position.positionId
        )
    );

  return (
    <section className="rounded-2xl border border-border bg-surface">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5 sm:p-6">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

            <MapPin className="h-5 w-5" />

          </div>

          <div>

            <h2 className="text-base font-semibold">
              Athlete positions
            </h2>

            <p className="mt-0.5 text-xs text-muted">
              {positionCount}
              {" assigned "}
              {positionCount === 1
                ? "position"
                : "positions"}
            </p>

          </div>

        </div>

        {canEdit && (
          <ManagePositionsDialog
            key={`positions-${athlete.id}`}
            athlete={athlete}
            teamId={teamId}
            teamName={teamName}
            availablePositions={availablePositions}
          />
        )}

      </div>

      {/* CONTENT */}

      <div className="space-y-5 p-5 sm:p-6">

        {/* READ-ONLY NOTICE */}

        {!canEdit && (

          <div className="flex items-start gap-2 rounded-lg bg-background p-3">

            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

            <p className="text-xs leading-relaxed text-muted">

              {!canManagePositions
                ? "You have read-only access to athlete positions."
                : !athlete.isAthleteActive
                  ? "Positions cannot be modified while the athlete's organization record is inactive."
                  : "Reactivate this athlete before modifying their position assignments."}

            </p>

          </div>

        )}

        {/* UNAVAILABLE POSITIONS NOTICE */}

        {hasUnavailablePositions && (

          <div className="flex items-start gap-2 rounded-lg border border-warning/20 bg-warning/10 p-3">

            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

            <p className="text-xs leading-relaxed text-muted">
              One or more assigned positions
              are no longer available for
              this sport.
            </p>

          </div>

        )}

        {/* EMPTY STATE */}

        {positionCount === 0 ? (

          <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-8 text-center">

            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">

              <MapPin className="h-6 w-6" />

            </div>

            <h3 className="text-sm font-semibold">
              No positions assigned
            </h3>

            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">

              {availablePositions.length === 0
                ? "Positions have not been configured for this sport."
                : canEdit
                  ? "Use Manage positions to assign a primary position and any additional positions."
                  : "This athlete does not currently have any assigned positions."}

            </p>

          </div>

        ) : (

          <>

            {/* PRIMARY POSITION */}

            <div className="space-y-2">

              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Primary position
              </h3>

              {primaryPosition ? (

                <PositionCard
                  position={primaryPosition}
                  isAvailable={
                    availablePositionIds.has(
                      primaryPosition.positionId
                    )
                  }
                />

              ) : (

                <div className="flex items-center gap-2 rounded-lg border border-warning/20 bg-warning/10 p-3">

                  <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />

                  <p className="text-xs text-muted">
                    No primary position designated.
                  </p>

                </div>

              )}

            </div>

            {/* SECONDARY POSITIONS */}

            <div className="space-y-2">

              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Secondary positions
              </h3>

              {secondaryPositions.length > 0 ? (

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

                  {secondaryPositions.map(
                    (position) => (

                      <PositionCard
                        key={position.id}
                        position={position}
                        isAvailable={
                          availablePositionIds.has(
                            position.positionId
                          )
                        }
                      />

                    )
                  )}

                </div>

              ) : (

                <p className="rounded-lg bg-background p-3 text-xs text-muted">
                  No secondary positions assigned.
                </p>

              )}

            </div>

          </>

        )}

        {/* FOOTER */}

        <div className="flex items-start gap-2 border-t border-border pt-4">

          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

          <p className="text-xs leading-relaxed text-muted">
            Position assignments are specific
            to {teamName}. An athlete may have
            multiple positions but only one
            primary position.
          </p>

        </div>

      </div>

    </section>
  );
}