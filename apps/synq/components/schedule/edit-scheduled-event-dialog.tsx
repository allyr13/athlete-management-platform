"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  CalendarDays,
  Pencil,
  X,
} from "lucide-react";

import type {
  ScheduledEvent,
} from "@repo/supabase/types/scheduled-events";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  updateScheduledEvent,
} from "../../app/(workspace)/schedule/actions";

import {
  getScheduledEventFormValues,
  hasScheduledEventFormChanges,
  toUpdateScheduledEventInput,
  type ScheduledEventFormValues,
} from "../../lib/scheduled-event-validation";

import {
  ScheduledEventForm,
} from "./scheduled-event-form";

import {
  ScheduledEventConflictPreview,
} from "./scheduled-event-conflict-preview";


// =========================================================
// PROPS
// =========================================================

type EditScheduledEventDialogProps = {
  teamId: string;
  teamName: string;
  event: ScheduledEvent;
  groups: readonly ResolvedPracticeGroup[];
  disabled?: boolean;
  iconOnly?: boolean;
  buttonLabel?: string;
  buttonClassName?: string;
};


// =========================================================
// COMPONENT
// =========================================================

export function EditScheduledEventDialog({
  teamId,
  teamName,
  event,
  groups,
  disabled = false,
  iconOnly = false,
  buttonLabel = "Edit event",
  buttonClassName,
}: EditScheduledEventDialogProps) {
  const router = useRouter();

  const titleId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState<string | null>(null);

  const [formVersion, setFormVersion] =
    useState(0);


  // =======================================================
  // FORM STATE
  // =======================================================

  const [originalValues, setOriginalValues] =
    useState<ScheduledEventFormValues>(
      () => getScheduledEventFormValues(event)
    );

  const [values, setValues] =
    useState<ScheduledEventFormValues>(
      () => getScheduledEventFormValues(event)
    );

  const hasChanges =
    hasScheduledEventFormChanges(
      originalValues,
      values
    );

  const conflictPreviewKey = JSON.stringify([
    teamId,
    event.id,
    values.eventDate,
    values.startTime,
    values.endTime,
    [...new Set(values.practiceGroupIds)].sort(),
  ]);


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

    const initialValues =
      getScheduledEventFormValues(event);

    setOriginalValues(initialValues);
    setValues(initialValues);
    setSubmitError(null);

    setFormVersion(
      (previous) => previous + 1
    );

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

    if (
      !force &&
      hasChanges &&
      !window.confirm(
        "Discard your unsaved event changes?"
      )
    ) {
      return;
    }

    dialogRef.current?.close();

    setIsOpen(false);
    setSubmitError(null);
  }


  // =======================================================
  // FORM CHANGES
  // =======================================================

  function handleChange(
    nextValues: ScheduledEventFormValues
  ) {
    setValues(nextValues);

    if (submitError) {
      setSubmitError(null);
    }
  }


  // =======================================================
  // UPDATE EVENT
  // =======================================================

  async function handleSubmit(
    formValues: ScheduledEventFormValues
  ) {
    if (
      submittingRef.current ||
      !hasScheduledEventFormChanges(
        originalValues,
        formValues
      )
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const input =
        toUpdateScheduledEventInput(
          event.id,
          formValues
        );

      const result =
        await updateScheduledEvent(
          teamId,
          input
        );

      if (!result.success) {
        setSubmitError(result.error);
        return;
      }

      closeDialog(true);

      router.refresh();
    } catch (error) {
      console.error(
        "Unable to update scheduled event:",
        error
      );

      setSubmitError(
        "Unable to update the event. " +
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
      ? "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
      : "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";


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
        <Pencil className="h-4 w-4" />

        {!iconOnly && buttonLabel}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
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
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl overflow-hidden border-0 border-l border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/40"
      >
        {isOpen && (
          <div className="flex h-full flex-col">
            {/* HEADER */}

            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CalendarDays
                    className="h-5 w-5"
                  />
                </div>

                <div className="min-w-0">
                  <h2
                    id={titleId}
                    className="text-lg font-semibold text-foreground"
                  >
                    Edit scheduled event
                  </h2>

                  <p className="mt-1 truncate text-sm text-muted">
                    {event.title}
                  </p>

                  <p className="mt-0.5 text-xs text-muted">
                    {teamName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close edit event dialog"
                onClick={() => closeDialog()}
                disabled={isSubmitting}
                className="shrink-0 rounded-lg p-2 text-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            {/* FORM AND CONFLICT PREVIEW */}

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
              <ScheduledEventConflictPreview
                key={conflictPreviewKey}
                teamId={teamId}
                values={values}
                scheduledEventId={event.id}
                disabled={isSubmitting}
              />

              <ScheduledEventForm
                key={formVersion}
                mode="edit"
                values={values}
                groups={groups}
                onChange={handleChange}
                onSubmit={handleSubmit}
                onCancel={() =>
                  closeDialog()
                }
                isSubmitting={isSubmitting}
                submitError={submitError}
                hasChanges={hasChanges}
              />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}