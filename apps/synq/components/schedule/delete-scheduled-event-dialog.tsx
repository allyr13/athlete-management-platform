"use client";

import {
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  CalendarDays,
  Clock,
  Loader2,
  MapPin,
  Trash2,
  X,
} from "lucide-react";

import {
  formatScheduledEventType,
  formatScheduledEventTimeRange,
  type ScheduledEvent,
} from "@repo/supabase/types/scheduled-events";

import {
  deleteScheduledEvent,
} from "../../app/(workspace)/schedule/actions";

import {
  formatCalendarDate,
} from "../../lib/weekly-calendar";


// =========================================================
// PROPS
// =========================================================

type DeleteScheduledEventDialogProps = {
  teamId: string;

  event: ScheduledEvent;

  disabled?: boolean;

  iconOnly?: boolean;

  buttonLabel?: string;

  buttonClassName?: string;

  redirectAfterDelete?: string;
};


// =========================================================
// COMPONENT
// =========================================================

export function DeleteScheduledEventDialog({
  teamId,
  event,
  disabled = false,
  iconOnly = false,
  buttonLabel = "Delete event",
  buttonClassName,
  redirectAfterDelete,
}: DeleteScheduledEventDialogProps) {
  const router = useRouter();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState<string | null>(null);


  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function openDialog() {
    if (
      disabled ||
      submittingRef.current
    ) {
      return;
    }

    setSubmitError(null);

    setIsOpen(true);

    dialogRef.current?.showModal();
  }


  // =======================================================
  // CLOSE DIALOG
  // =======================================================

  function closeDialog(
    force = false
  ) {
    if (
      submittingRef.current &&
      !force
    ) {
      return;
    }

    dialogRef.current?.close();

    setIsOpen(false);

    setSubmitError(null);
  }


  // =======================================================
  // DELETE EVENT
  // =======================================================

  async function handleDelete() {
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result =
        await deleteScheduledEvent(
          teamId,
          event.id
        );

      if (!result.success) {
        setSubmitError(result.error);
        return;
      }

      closeDialog(true);

      if (redirectAfterDelete) {
        router.replace(
          redirectAfterDelete
        );
      }

      router.refresh();
    } catch (error) {
      console.error(
        "Unable to delete scheduled event:",
        error
      );

      setSubmitError(
        "Unable to delete the event. " +
        "Please try again."
      );
    } finally {
      submittingRef.current = false;

      setIsSubmitting(false);
    }
  }


  // =======================================================
  // BUTTON STYLES
  // =======================================================

  const defaultButtonClassName =
    iconOnly
      ? "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition hover:border-danger/40 hover:bg-danger/5 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
      : "inline-flex items-center justify-center gap-2 rounded-lg border border-danger/30 bg-surface px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger/5 disabled:cursor-not-allowed disabled:opacity-50";


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        disabled={
          disabled || isSubmitting
        }
        aria-label={buttonLabel}
        title={buttonLabel}
        className={
          buttonClassName ??
          defaultButtonClassName
        }
      >
        <Trash2 className="h-4 w-4" />

        {!iconOnly && buttonLabel}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`delete-event-title-${event.id}`}
        onCancel={(dialogEvent) => {
          dialogEvent.preventDefault();

          closeDialog();
        }}
        onClose={() => {
          setIsOpen(false);
        }}
        onClick={(dialogEvent) => {
          if (
            dialogEvent.target ===
            dialogEvent.currentTarget
          ) {
            closeDialog();
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/40"
      >
        {isOpen && (
          <div className="p-6">
            {/* HEADER */}

            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                <Trash2 className="h-6 w-6" />
              </div>

              <button
                type="button"
                aria-label="Close delete event dialog"
                onClick={() => closeDialog()}
                disabled={isSubmitting}
                className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h2
              id={`delete-event-title-${event.id}`}
              className="mt-4 text-lg font-semibold text-foreground"
            >
              Delete scheduled event?
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-muted">
              This event will be permanently
              removed from the team schedule.
              This action cannot be undone.
            </p>


            {/* EVENT SUMMARY */}

            <div className="mt-5 space-y-3 rounded-xl border border-border bg-background p-4">
              <div>
                <p className="font-semibold text-foreground">
                  {event.title}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {formatScheduledEventType(
                    event.eventType
                  )}
                </p>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <CalendarDays
                    className="h-4 w-4 shrink-0"
                  />

                  {formatCalendarDate(
                    event.eventDate
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm text-muted">
                  <Clock
                    className="h-4 w-4 shrink-0"
                  />

                  {formatScheduledEventTimeRange(
                    event.startTime,
                    event.endTime
                  )}
                </div>

                {event.location && (
                  <div className="flex items-center gap-2 text-sm text-muted">
                    <MapPin
                      className="h-4 w-4 shrink-0"
                    />

                    {event.location}
                  </div>
                )}
              </div>
            </div>


            {/* DELETION NOTICE */}

            <div className="mt-4 flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-muted"
              />

              <p className="text-xs leading-relaxed text-muted">
                Deleting this event will not
                delete any practice groups,
                athletes, or academic schedules.
              </p>
            </div>


            {/* ERROR */}

            {submitError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                />

                <p className="text-sm text-danger">
                  {submitError}
                </p>
              </div>
            )}


            {/* ACTIONS */}

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-5">
              <button
                type="button"
                onClick={() => closeDialog()}
                disabled={isSubmitting}
                className="rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-background disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                  />
                ) : (
                  <Trash2
                    className="h-4 w-4"
                  />
                )}

                {isSubmitting
                  ? "Deleting..."
                  : "Delete event"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}