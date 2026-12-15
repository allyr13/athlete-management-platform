"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  CalendarPlus,
  Plus,
  X,
} from "lucide-react";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  createScheduledEvent,
} from "../../app/(workspace)/schedule/actions";

import {
  createEmptyScheduledEventForm,
  hasScheduledEventFormChanges,
  toCreateScheduledEventInput,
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

type CreateScheduledEventDialogProps = {
  teamId: string;
  teamName: string;
  groups: readonly ResolvedPracticeGroup[];
  defaultDate: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
  defaultPracticeGroupIds?: readonly string[];
  disabled?: boolean;
  buttonLabel?: string;
  buttonClassName?: string;
};


// =========================================================
// COMPONENT
// =========================================================

export function CreateScheduledEventDialog({
  teamId,
  teamName,
  groups,
  defaultDate,
  defaultStartTime = "15:00",
  defaultEndTime = "16:00",
  defaultPracticeGroupIds = [],
  disabled = false,
  buttonLabel = "Create event",
  buttonClassName,
}: CreateScheduledEventDialogProps) {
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
  // INITIAL FORM VALUES
  // =======================================================

  function getInitialValues():
    ScheduledEventFormValues {
    const activeGroupIds = new Set(
      groups
        .filter((group) => group.isActive)
        .map((group) => group.id)
    );

    return {
      ...createEmptyScheduledEventForm(
        defaultDate
      ),

      startTime: defaultStartTime,

      endTime: defaultEndTime,

      practiceGroupIds: [
        ...new Set(
          defaultPracticeGroupIds.filter(
            (id) => activeGroupIds.has(id)
          )
        ),
      ],
    };
  }

  const [originalValues, setOriginalValues] =
    useState<ScheduledEventFormValues>(
      getInitialValues
    );

  const [values, setValues] =
    useState<ScheduledEventFormValues>(
      getInitialValues
    );

  const hasChanges =
    hasScheduledEventFormChanges(
      originalValues,
      values
    );

  const hasActiveGroups = groups.some(
    (group) => group.isActive
  );

  const conflictPreviewKey = JSON.stringify([
    teamId,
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
      !hasActiveGroups ||
      submittingRef.current
    ) {
      return;
    }

    const initialValues =
      getInitialValues();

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
  // CREATE EVENT
  // =======================================================

  async function handleSubmit(
    formValues: ScheduledEventFormValues
  ) {
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const input =
        toCreateScheduledEventInput(
          formValues
        );

      const result =
        await createScheduledEvent(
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
        "Unable to create scheduled event:",
        error
      );

      setSubmitError(
        "Unable to create the event. " +
        "Please try again."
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
      <button
        type="button"
        onClick={openDialog}
        disabled={
          disabled ||
          !hasActiveGroups ||
          isSubmitting
        }
        title={
          !hasActiveGroups
            ? "Create an active practice group first."
            : buttonLabel
        }
        className={
          buttonClassName ??
          "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        }
      >
        <Plus className="h-4 w-4" />

        {buttonLabel}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();

          closeDialog();
        }}
        onClose={() => {
          setIsOpen(false);
        }}
        onClick={(event) => {
          if (
            event.target ===
            event.currentTarget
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
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CalendarPlus
                    className="h-5 w-5"
                  />
                </div>

                <div>
                  <h2
                    id={titleId}
                    className="text-lg font-semibold text-foreground"
                  >
                    Create scheduled event
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    {teamName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close create event dialog"
                onClick={() => closeDialog()}
                disabled={isSubmitting}
                className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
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
                disabled={isSubmitting}
              />

              <ScheduledEventForm
                key={formVersion}
                mode="create"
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