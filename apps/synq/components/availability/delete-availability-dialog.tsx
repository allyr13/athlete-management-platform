"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  Trash2,
  X,
} from "lucide-react";

import {
  CLASS_WEEKDAYS,
  formatClassTimeRange,
} from "@repo/supabase/types/class-schedules";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import {
  deleteAthleteAvailability,
} from "../../app/(workspace)/availability/actions";


// =========================================================
// COMPONENT PROPS
// =========================================================

type DeleteAvailabilityDialogProps = {
  availability: AthleteAvailability;
  teamId: string;
  athleteName: string;
  disabled?: boolean;
};


// =========================================================
// RECURRENCE DISPLAY
// =========================================================

function getRecurrenceLabel(
  availability: AthleteAvailability
): string {

  switch (availability.recurrenceType) {

    case "one_time":
      return "One time";

    case "daily":
      return "Every day";

    case "weekly": {

      const weekday =
        CLASS_WEEKDAYS.find(
          (day) =>
            day.value === availability.dayOfWeek
        );

      return weekday
        ? `Every ${weekday.label}`
        : "Weekly";

    }

  }

}


// =========================================================
// TIME DISPLAY
// =========================================================

function getTimeLabel(
  availability: AthleteAvailability
): string {

  if (availability.isAllDay) {
    return "All day";
  }

  if (
    availability.startTime === null ||
    availability.endTime === null
  ) {
    return "Time unavailable";
  }

  return formatClassTimeRange(
    availability.startTime,
    availability.endTime
  );

}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function DeleteAvailabilityDialog({
  availability,
  teamId,
  athleteName,
  disabled = false,
}: DeleteAvailabilityDialogProps) {

  const router = useRouter();

  const dialogId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [requiresRefresh, setRequiresRefresh] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);


  // =======================================================
  // DISPLAY VALUES
  // =======================================================

  const recurrenceLabel =
    getRecurrenceLabel(availability);

  const timeLabel =
    getTimeLabel(availability);

  const dateLabel =
    availability.effectiveStartDate ===
    availability.effectiveEndDate

      ? formatAcademicTermDate(
          availability.effectiveStartDate
        )

      : `${formatAcademicTermDate(
          availability.effectiveStartDate
        )} – ${formatAcademicTermDate(
          availability.effectiveEndDate
        )}`;


  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function handleOpen(): void {

    if (
      disabled ||
      submittingRef.current ||
      dialogRef.current?.open
    ) {
      return;
    }

    setError(null);

    setRequiresRefresh(false);

    dialogRef.current?.showModal();

  }


  // =======================================================
  // CLOSE DIALOG
  // =======================================================

  function handleClose(): void {

    if (submittingRef.current) {
      return;
    }

    dialogRef.current?.close();

    if (requiresRefresh) {
      router.refresh();
    }

    setError(null);

    setRequiresRefresh(false);

  }


  // =======================================================
  // CONFIRM DELETION
  // =======================================================

  async function handleDelete(): Promise<void> {

    if (
      disabled ||
      submittingRef.current ||
      requiresRefresh
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);

    setError(null);

    try {

      const result =
        await deleteAthleteAvailability(
          teamId,
          availability.id
        );

      if (!result.success) {

        setError(result.error);

        return;

      }

      dialogRef.current?.close();

      router.refresh();

    } catch {

      setRequiresRefresh(true);

      setError(
        "Unable to confirm whether this rule was deleted. Close this dialog to refresh the page before trying again."
      );

    } finally {

      submittingRef.current = false;

      setIsSubmitting(false);

    }

  }


  // =======================================================
  // COMPONENT RENDER
  // =======================================================

  return (

    <>

      {/* DELETE TRIGGER */}

      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        aria-label={`Delete ${availability.title}`}
        title="Delete availability"
        className="
          inline-flex min-h-9 items-center
          justify-center gap-2 rounded-lg
          border border-danger/20 bg-surface
          px-3 py-2 text-sm font-medium
          text-danger transition-colors
          hover:bg-danger/5
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >

        <Trash2 className="h-4 w-4" />

        Delete

      </button>


      {/* DELETE CONFIRMATION DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
        aria-busy={isSubmitting}
        onCancel={(event) => {
          event.preventDefault();
          handleClose();
        }}
        className="
          fixed inset-0 m-auto
          max-h-[90dvh]
          w-[calc(100%-2rem)]
          max-w-md overflow-y-auto
          rounded-2xl border border-border
          bg-surface p-0 text-foreground
          shadow-2xl backdrop:bg-black/50
        "
      >

        {/* HEADER */}

        <header className="
          flex items-start justify-between gap-3
          border-b border-border px-5 py-4
        ">

          <div className="flex items-start gap-3">

            <div className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-danger/10 text-danger
            ">

              <Trash2 className="h-5 w-5" />

            </div>

            <div>

              <h2
                id={`${dialogId}-title`}
                className="text-lg font-semibold"
              >

                Delete availability

              </h2>

              <p className="mt-1 text-sm text-muted">

                Permanently remove this rule.

              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close delete dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg text-muted
              hover:bg-background
              disabled:opacity-40
            "
          >

            <X className="h-5 w-5" />

          </button>

        </header>


        {/* CONTENT */}

        <div className="space-y-4 p-5">

          <p
            id={`${dialogId}-description`}
            className="text-sm text-foreground"
          >

            Are you sure you want to permanently delete
            this availability rule for{" "}

            <span className="font-semibold">
              {athleteName}
            </span>?

          </p>


          {/* RULE SUMMARY */}

          <div className="
            space-y-3 rounded-xl
            border border-border bg-background p-4
          ">

            <div>

              <p className="text-xs text-muted">

                Availability rule

              </p>

              <p className="mt-1 break-words font-semibold">

                {availability.title}

              </p>

            </div>

            <div className="
              grid grid-cols-2 gap-3
              border-t border-border pt-3
            ">

              <div>

                <p className="text-xs text-muted">

                  Recurrence

                </p>

                <p className="mt-1 text-sm font-medium">

                  {recurrenceLabel}

                </p>

              </div>

              <div>

                <p className="text-xs text-muted">

                  Time

                </p>

                <p className="mt-1 text-sm font-medium">

                  {timeLabel}

                </p>

              </div>

              <div className="col-span-2">

                <p className="text-xs text-muted">

                  Effective dates

                </p>

                <p className="mt-1 text-sm font-medium">

                  {dateLabel}

                </p>

              </div>

              <div>

                <p className="text-xs text-muted">

                  Status

                </p>

                <p className={`
                  mt-1 text-sm font-medium
                  ${
                    availability.isActive
                      ? "text-success"
                      : "text-muted"
                  }
                `}>

                  {availability.isActive
                    ? "Enabled"
                    : "Disabled"}

                </p>

              </div>

            </div>

          </div>


          {/* PERMANENT DELETION WARNING */}

          <div className="
            flex items-start gap-2
            rounded-lg border border-danger/20
            bg-danger/5 p-3
          ">

            <AlertTriangle className="
              mt-0.5 h-4 w-4
              shrink-0 text-danger
            " />

            <div>

              <p className="text-sm font-semibold text-danger">

                This action cannot be undone.

              </p>

              <p className="mt-1 text-xs text-muted">

                All occurrences associated with this
                individual rule will be removed from
                future scheduling calculations.

                Other availability rules will not
                be deleted.

              </p>

            </div>

          </div>

          {availability.isActive && (

            <div className="flex items-start gap-2">

              <AlertCircle className="
                mt-0.5 h-4 w-4
                shrink-0 text-muted
              " />

              <p className="text-xs text-muted">

                If you only want to temporarily stop
                using this rule, cancel and deactivate
                it instead.

              </p>

            </div>

          )}

          {error && (

            <div
              role="alert"
              className="
                rounded-lg border border-danger/30
                bg-danger/5 p-3
                text-sm text-danger
              "
            >

              {error}

            </div>

          )}

        </div>


        {/* FOOTER */}

        <footer className="
          flex flex-col-reverse gap-2
          border-t border-border px-5 py-4
          sm:flex-row sm:justify-end
        ">

          <button
            type="button"
            autoFocus
            disabled={isSubmitting}
            onClick={handleClose}
            className="
              inline-flex min-h-10 items-center
              justify-center rounded-lg
              border border-border bg-surface
              px-4 py-2.5 text-sm font-medium
              hover:bg-background
              disabled:opacity-50
            "
          >

            {requiresRefresh
              ? "Close and refresh"
              : "Cancel"}

          </button>

          <button
            type="button"
            disabled={
              disabled ||
              isSubmitting ||
              requiresRefresh
            }
            onClick={handleDelete}
            className="
              inline-flex min-h-10 items-center
              justify-center gap-2 rounded-lg
              bg-danger px-4 py-2.5
              text-sm font-semibold text-white
              transition-colors hover:opacity-90
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >

            {isSubmitting ? (

              <>

                <Loader2 className="h-4 w-4 animate-spin" />

                Deleting...

              </>

            ) : (

              <>

                <Trash2 className="h-4 w-4" />

                Delete permanently

              </>

            )}

          </button>

        </footer>

      </dialog>

    </>

  );

}