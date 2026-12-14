"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  MapPin,
  X,
  Star,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Info,
  Save,
} from "lucide-react";

import { useRouter } from "next/navigation";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  updateAthletePositions,
} from "../../app/(workspace)/roster/position-actions";

import {
  positionAssignmentSchema,
  havePositionsChanged,
  canModifyAthletePositions,
  type PositionFormValues,
} from "../../lib/position-validation";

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

type ManagePositionsDialogProps = {
  athlete: RosterAthlete;
  teamId: string;
  teamName: string;
  availablePositions: AvailablePosition[];
};

// =========================================================
// INITIAL FORM VALUES
// =========================================================

function getInitialValues(
  athlete: RosterAthlete
): PositionFormValues {
  return {
    positionIds: athlete.positions.map(
      (position) => position.positionId
    ),

    primaryPositionId:
      athlete.positions.find(
        (position) => position.isPrimary
      )?.positionId ?? null,
  };
}

// =========================================================
// COMPONENT
// =========================================================

export function ManagePositionsDialog({
  athlete,
  teamId,
  teamName,
  availablePositions,
}: ManagePositionsDialogProps) {
  const router = useRouter();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [values, setValues] =
    useState<PositionFormValues>(
      () => getInitialValues(athlete)
    );

  // =======================================================
  // DERIVED STATE
  // =======================================================

  const originalValues =
    getInitialValues(athlete);

  const hasChanges =
    havePositionsChanged(
      originalValues,
      values
    );

  const canModify =
    canModifyAthletePositions(
      athlete.rosterStatus,
      athlete.isAthleteActive
    );

  const sortedPositions = [
    ...availablePositions,
  ].sort(
    (a, b) =>
      a.sort_order - b.sort_order ||
      a.name.localeCompare(b.name)
  );

  const selectedPositions =
    sortedPositions.filter(
      (position) =>
        values.positionIds.includes(
          position.id
        )
    );

  const unavailablePositions =
    athlete.positions.filter(
      (position) =>
        values.positionIds.includes(
          position.positionId
        ) &&
        !availablePositions.some(
          (available) =>
            available.id ===
            position.positionId
        )
    );

  const previewPositions = [
    ...selectedPositions,
  ].sort((a, b) => {
    if (
      a.id === values.primaryPositionId
    ) {
      return -1;
    }

    if (
      b.id === values.primaryPositionId
    ) {
      return 1;
    }

    return (
      a.sort_order - b.sort_order
    );
  });

  const validation =
    positionAssignmentSchema.safeParse({
      teamAthleteId: athlete.id,
      ...values,
    });

  const canSubmit =
    canModify &&
    hasChanges &&
    validation.success &&
    unavailablePositions.length === 0 &&
    !isSubmitting;

  // =======================================================
  // DIALOG MANAGEMENT
  // =======================================================

  function openDialog() {
    if (!canModify) {
      return;
    }

    setValues(
      getInitialValues(athlete)
    );

    setError(null);

    dialogRef.current?.showModal();

    setIsOpen(true);
  }

  function closeDialog() {
    if (submittingRef.current) {
      return;
    }

    dialogRef.current?.close();

    setIsOpen(false);

    setValues(
      getInitialValues(athlete)
    );

    setError(null);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  // =======================================================
  // TOGGLE POSITION
  // =======================================================

  function togglePosition(
    positionId: string
  ) {
    if (submittingRef.current) {
      return;
    }

    setError(null);

    setValues((previous) => {
      const isSelected =
        previous.positionIds.includes(
          positionId
        );

      // Remove an existing position.

      if (isSelected) {
        const nextPositionIds =
          previous.positionIds.filter(
            (id) => id !== positionId
          );

        const nextAvailablePrimary =
          sortedPositions.find(
            (position) =>
              nextPositionIds.includes(
                position.id
              )
          )?.id ?? null;

        return {
          positionIds: nextPositionIds,

          primaryPositionId:
            nextPositionIds.length === 0
              ? null
              : previous.primaryPositionId ===
                  positionId ||
                previous.primaryPositionId ===
                  null
                ? nextAvailablePrimary
                : previous.primaryPositionId,
        };
      }

      // Prevent selection of unavailable positions.

      if (
        !availablePositions.some(
          (position) =>
            position.id === positionId
        )
      ) {
        return previous;
      }

      // Add a new position.

      return {
        positionIds: [
          ...previous.positionIds,
          positionId,
        ],

        primaryPositionId:
          previous.primaryPositionId ??
          positionId,
      };
    });
  }

  // =======================================================
  // CHANGE PRIMARY POSITION
  // =======================================================

  function selectPrimaryPosition(
    positionId: string
  ) {
    if (submittingRef.current) {
      return;
    }

    setError(null);

    setValues((previous) => {
      if (
        !previous.positionIds.includes(
          positionId
        )
      ) {
        return previous;
      }

      if (
        !availablePositions.some(
          (position) =>
            position.id === positionId
        )
      ) {
        return previous;
      }

      return {
        ...previous,
        primaryPositionId: positionId,
      };
    });
  }

  // =======================================================
  // CLEAR ALL POSITIONS
  // =======================================================

  function clearPositions() {
    if (submittingRef.current) {
      return;
    }

    setError(null);

    setValues({
      positionIds: [],
      primaryPositionId: null,
    });
  }

  // =======================================================
  // RESET FORM
  // =======================================================

  function resetPositions() {
    if (submittingRef.current) {
      return;
    }

    setError(null);

    setValues(
      getInitialValues(athlete)
    );
  }

  // =======================================================
  // SUBMIT FORM
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      !canModify ||
      !hasChanges
    ) {
      return;
    }

    const result =
      positionAssignmentSchema.safeParse({
        teamAthleteId: athlete.id,
        ...values,
      });

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ??
        "Invalid position selection."
      );

      return;
    }

    if (unavailablePositions.length > 0) {
      setError(
        "Remove unavailable positions before saving."
      );

      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setError(null);

    try {
      const response =
        await updateAthletePositions(
          teamId,
          result.data
        );

      if (!response.success) {
        setError(response.error);
        return;
      }

      dialogRef.current?.close();

      setIsOpen(false);

      router.refresh();

    } catch {
      setError(
        "Unable to confirm the position update. Refresh the page before retrying."
      );

    } finally {
      submittingRef.current = false;

      setIsSubmitting(false);
    }
  }

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>
      {/* TRIGGER */}

      <button
        type="button"
        onClick={openDialog}
        disabled={!canModify}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
      >
        <MapPin className="h-4 w-4" />

        Manage positions
      </button>

      {/* DIALOG */}

      <dialog
        ref={dialogRef}
        aria-label="Manage athlete positions"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => setIsOpen(false)}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >

        {/* HEADER */}

        <div className="flex items-start gap-3 border-b border-border p-5 sm:p-6">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

            <MapPin className="h-5 w-5" />

          </div>

          <div className="min-w-0 flex-1">

            <h2 className="text-lg font-semibold">
              Manage positions
            </h2>

            <p className="mt-1 text-sm text-muted">
              {athlete.displayName}
              {" · "}
              {teamName}
            </p>

          </div>

          <button
            type="button"
            onClick={closeDialog}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-muted hover:bg-background disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>

          <div className="space-y-6 p-5 sm:p-6">

            {/* ERROR MESSAGE */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              >

                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                {error}

              </div>
            )}

            {/* AVAILABLE POSITIONS */}

            <fieldset
              disabled={isSubmitting}
              className="space-y-3"
            >

              <legend className="text-sm font-semibold">
                Available positions
              </legend>

              <div className="flex flex-wrap items-center justify-between gap-2">

                <p className="text-xs text-muted">
                  Select all positions this
                  athlete can play.
                </p>

                <span className="rounded-md bg-primary-soft px-2 py-1 text-xs font-medium text-primary">
                  {values.positionIds.length}
                  {" selected"}
                </span>

              </div>

              {sortedPositions.length > 0 ? (

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

                  {sortedPositions.map(
                    (position) => {
                      const isSelected =
                        values.positionIds.includes(
                          position.id
                        );

                      const isPrimary =
                        values.primaryPositionId ===
                        position.id;

                      return (
                        <label
                          key={position.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                            isSelected
                              ? "border-primary bg-primary-soft"
                              : "border-border hover:bg-background"
                          } ${
                            isSubmitting
                              ? "cursor-not-allowed opacity-60"
                              : ""
                          }`}
                        >

                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              togglePosition(
                                position.id
                              )
                            }
                            className="h-4 w-4 shrink-0 accent-primary"
                          />

                          <div className="min-w-0 flex-1">

                            <p className="text-sm font-semibold">
                              {position.abbreviation}
                            </p>

                            <p className="mt-0.5 text-xs text-muted">
                              {position.name}
                            </p>

                          </div>

                          {isPrimary && (
                            <Star
                              aria-label="Primary position"
                              className="h-4 w-4 shrink-0 fill-secondary text-secondary"
                            />
                          )}

                        </label>
                      );
                    }
                  )}

                </div>

              ) : (

                <div className="rounded-xl border border-border bg-background p-4">

                  <p className="text-sm font-medium">
                    No positions available
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Positions have not been
                    configured for this sport.
                  </p>

                </div>

              )}

            </fieldset>

            {/* UNAVAILABLE ASSIGNMENTS */}

            {unavailablePositions.length > 0 && (

              <section className="space-y-3 rounded-xl border border-warning/20 bg-warning/10 p-4">

                <div className="flex items-start gap-2">

                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

                  <div>

                    <h3 className="text-sm font-semibold">
                      Unavailable positions
                    </h3>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      These previously assigned
                      positions are no longer
                      available. Remove them
                      before saving.
                    </p>

                  </div>

                </div>

                {unavailablePositions.map(
                  (position) => (
                    <div
                      key={position.positionId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3"
                    >

                      <div>

                        <p className="text-sm font-medium">
                          {position.abbreviation}
                        </p>

                        <p className="text-xs text-muted">
                          {position.name}
                        </p>

                      </div>

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          togglePosition(
                            position.positionId
                          )
                        }
                        className="rounded-lg px-2 py-1 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
                      >
                        Remove
                      </button>

                    </div>
                  )
                )}

              </section>

            )}

            {/* PRIMARY POSITION */}

            <fieldset
              disabled={isSubmitting}
              className="space-y-3 border-t border-border pt-5"
            >

              <legend className="text-sm font-semibold">
                Primary position
              </legend>

              <p className="text-xs text-muted">
                Choose the athlete's main
                position from their selected
                positions.
              </p>

              {selectedPositions.length > 0 ? (

                <div className="space-y-2">

                  {selectedPositions.map(
                    (position) => {
                      const isPrimary =
                        values.primaryPositionId ===
                        position.id;

                      return (
                        <label
                          key={position.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                            isPrimary
                              ? "border-primary bg-primary-soft"
                              : "border-border hover:bg-background"
                          }`}
                        >

                          <input
                            type="radio"
                            name="primaryPosition"
                            value={position.id}
                            checked={isPrimary}
                            onChange={() =>
                              selectPrimaryPosition(
                                position.id
                              )
                            }
                            className="h-4 w-4 accent-primary"
                          />

                          <div className="min-w-0 flex-1">

                            <p className="text-sm font-medium">
                              {position.name}
                              {" ("}
                              {position.abbreviation}
                              {")"}
                            </p>

                          </div>

                          {isPrimary && (
                            <Star className="h-4 w-4 shrink-0 fill-secondary text-secondary" />
                          )}

                        </label>
                      );
                    }
                  )}

                </div>

              ) : (

                <p className="rounded-lg bg-background p-3 text-xs text-muted">
                  Select an available position
                  to designate a primary
                  position.
                </p>

              )}

              {values.positionIds.length > 0 &&
                !selectedPositions.some(
                  (position) =>
                    position.id ===
                    values.primaryPositionId
                ) && (
                  <p className="text-xs text-warning">
                    Select an available primary
                    position before saving.
                  </p>
                )}

            </fieldset>

            {/* ASSIGNMENT PREVIEW */}

            <section className="space-y-3 rounded-xl border border-border bg-background p-4">

              <div className="flex items-center justify-between gap-2">

                <h3 className="text-sm font-semibold">
                  Assignment preview
                </h3>

                <button
                  type="button"
                  onClick={clearPositions}
                  disabled={
                    isSubmitting ||
                    values.positionIds.length === 0
                  }
                  className="text-xs font-medium text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Clear all
                </button>

              </div>

              {previewPositions.length > 0 ? (

                <div className="flex flex-wrap gap-2">

                  {previewPositions.map(
                    (position) => {
                      const isPrimary =
                        values.primaryPositionId ===
                        position.id;

                      return (
                        <span
                          key={position.id}
                          title={position.name}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                            isPrimary
                              ? "bg-primary text-primary-foreground"
                              : "bg-primary-soft text-primary"
                          }`}
                        >

                          {isPrimary && (
                            <Star className="h-3 w-3 fill-current" />
                          )}

                          {position.abbreviation}

                        </span>
                      );
                    }
                  )}

                </div>

              ) : (

                <p className="text-xs text-muted">
                  {values.positionIds.length === 0
                    ? "No positions assigned."
                    : "No available positions selected."}
                </p>

              )}

              {unavailablePositions.length > 0 && (
                <p className="text-xs text-warning">
                  {unavailablePositions.length}
                  {" unavailable assignment(s) must be removed."}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted">

                <div className="flex items-center gap-1.5">

                  <span className="h-2.5 w-2.5 rounded-sm bg-primary" />

                  Primary

                </div>

                <div className="flex items-center gap-1.5">

                  <span className="h-2.5 w-2.5 rounded-sm bg-primary-soft" />

                  Secondary

                </div>

              </div>

            </section>

            {/* CLEAR ALL WARNING */}

            {originalValues.positionIds.length > 0 &&
              values.positionIds.length === 0 && (

                <div className="flex items-start gap-2 rounded-lg border border-warning/20 bg-warning/10 p-3">

                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

                  <p className="text-xs leading-relaxed text-muted">
                    Saving will remove all
                    current position assignments
                    for this athlete. Their
                    roster membership will
                    remain unchanged.
                  </p>

                </div>

              )}

            {/* GENERAL INFORMATION */}

            <div className="flex items-start gap-2 rounded-lg bg-background p-3">

              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

              <p className="text-xs leading-relaxed text-muted">
                Position assignments are
                specific to this team. An
                athlete may have multiple
                positions but only one
                primary position.
              </p>

            </div>

          </div>

          {/* FOOTER */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-5 sm:p-6">

            <button
              type="button"
              onClick={resetPositions}
              disabled={
                isSubmitting || !hasChanges
              }
              className="text-xs font-medium text-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset changes
            </button>

            <div className="flex flex-wrap justify-end gap-2">

              <button
                type="button"
                onClick={closeDialog}
                disabled={isSubmitting}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >

                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {isSubmitting
                  ? "Saving positions..."
                  : "Save positions"}

              </button>

            </div>

          </div>

        </form>

      </dialog>
    </>
  );
}