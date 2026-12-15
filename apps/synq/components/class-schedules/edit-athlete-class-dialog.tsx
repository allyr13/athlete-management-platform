"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  CalendarRange,
  Loader2,
  Pencil,
  Save,
  X,
} from "lucide-react";

import type {
  AthleteClass,
} from "@repo/supabase/types/class-schedules";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import {
  getGroupedAthleteClassFormValues,
  toAthleteClassFormValues,
  validateGroupedAthleteClassForm,
} from "../../lib/class-meeting-groups";

import type {
  GroupedAthleteClassFormValues,
} from "../../lib/class-meeting-groups";

import {
  getAthleteClassFormValues,
  hasAthleteClassChanges,
} from "../../lib/class-schedule-validation";

import {
  updateAthleteClass,
} from "../../app/(workspace)/class-schedules/actions";

import {
  AthleteClassForm,
} from "./athlete-class-form";


// =========================================================
// PROPS
// =========================================================

type EditAthleteClassDialogProps = {
  athleteClass: AthleteClass;

  teamId: string;
  athleteName: string;

  academicTermId: string;
  academicTermName: string;

  termStartDate: string;
  termEndDate: string;

  disabled?: boolean;
};


// =========================================================
// COMPONENT
// =========================================================

export function EditAthleteClassDialog({
  athleteClass,

  teamId,
  athleteName,

  academicTermId,
  academicTermName,

  termStartDate,
  termEndDate,

  disabled = false,
}: EditAthleteClassDialogProps) {
  const router = useRouter();

  const titleId = useId();
  const descriptionId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [values, setValues] =
    useState<GroupedAthleteClassFormValues | null>(
      null
    );

  const [error, setError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);


  // =======================================================
  // VALIDATION
  // =======================================================

  const validation = values
    ? validateGroupedAthleteClassForm(
        values,
        termStartDate,
        termEndDate
      )
    : null;

  const originalValues =
    getAthleteClassFormValues(athleteClass);

  const hasChanges = values
    ? hasAthleteClassChanges(
        originalValues,
        toAthleteClassFormValues(values)
      )
    : false;

  const canSubmit =
    !disabled &&
    !isSubmitting &&
    hasChanges &&
    validation?.success === true;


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

    setValues(
      getGroupedAthleteClassFormValues(
        athleteClass
      )
    );

    setError(null);

    dialogRef.current?.showModal();
  }


  // =======================================================
  // CLOSE DIALOG
  // =======================================================

  function closeDialog() {
    if (submittingRef.current) {
      return;
    }

    dialogRef.current?.close();

    setError(null);
    setValues(null);
  }


  // =======================================================
  // RESET FORM
  // =======================================================

  function resetForm() {
    if (submittingRef.current) {
      return;
    }

    setValues(
      getGroupedAthleteClassFormValues(
        athleteClass
      )
    );

    setError(null);
  }


  // =======================================================
  // HANDLE FORM CHANGES
  // =======================================================

  function handleFormChange(
    updatedValues: GroupedAthleteClassFormValues
  ) {
    if (submittingRef.current) {
      return;
    }

    setValues(updatedValues);
    setError(null);
  }


  // =======================================================
  // SUBMIT FORM
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      disabled ||
      submittingRef.current ||
      !values
    ) {
      return;
    }

    setError(null);

    const parsed =
      validateGroupedAthleteClassForm(
        values,
        termStartDate,
        termEndDate
      );

    if (!parsed.success) {
      setError(parsed.error);

      return;
    }

    if (
      !hasAthleteClassChanges(
        originalValues,
        parsed.data
      )
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);

    try {
      const result =
        await updateAthleteClass(
          teamId,
          {
            classId: athleteClass.id,

            academicTermId,

            ...parsed.data,
          }
        );

      if (!result.success) {
        setError(result.error);

        return;
      }

      dialogRef.current?.close();

      setError(null);
      setValues(null);

      router.refresh();
    } catch {
      setError(
        "Unable to confirm that the changes were saved. " +
        "Refresh the athlete's schedule before trying again."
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
      {/* EDIT BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        disabled={disabled || isSubmitting}
        aria-label={`Edit ${athleteClass.courseName}`}
        title="Edit class"
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:border-primary hover:bg-primary-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Pencil className="size-4" />

        Edit
      </button>


      {/* EDIT CLASS DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          event.preventDefault();

          closeDialog();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex max-h-[90dvh] min-h-0 flex-col"
        >
          {/* DIALOG HEADER */}

          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Pencil className="size-5" />
              </div>

              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-lg font-semibold text-foreground"
                >
                  Edit class
                </h2>

                <p
                  id={descriptionId}
                  className="mt-1 text-sm text-muted"
                >
                  Update course information and
                  recurring class meetings.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeDialog}
              disabled={isSubmitting}
              aria-label="Close edit class dialog"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="size-5" />
            </button>
          </div>


          {/* SCROLLABLE DIALOG BODY */}

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">

            {/* ATHLETE AND TERM CONTEXT */}

            <div className="space-y-3 rounded-xl border border-border bg-background p-4">
              <div>
                <p className="text-xs font-medium text-muted">
                  Athlete
                </p>

                <p className="mt-1 wrap-break-word text-sm font-semibold text-foreground">
                  {athleteName}
                </p>
              </div>

              <div className="flex items-start gap-2.5 border-t border-border pt-3">
                <CalendarRange className="mt-0.5 size-4 shrink-0 text-primary" />

                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted">
                    Working academic term
                  </p>

                  <p className="mt-1 wrap-break-word text-sm font-semibold text-foreground">
                    {academicTermName}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {formatAcademicTermDate(
                      termStartDate
                    )}

                    {" – "}

                    {formatAcademicTermDate(
                      termEndDate
                    )}
                  </p>
                </div>
              </div>
            </div>


            {/* REUSABLE CLASS FORM */}

            {values && (
              <AthleteClassForm
                values={values}
                termStartDate={termStartDate}
                termEndDate={termEndDate}
                onChange={handleFormChange}
                disabled={isSubmitting || disabled}
              />
            )}
          </div>


          {/* DIALOG FOOTER */}

          <div className="shrink-0 space-y-3 border-t border-border bg-surface px-5 py-4 sm:px-6">

            {/* SUBMISSION ERROR */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/5 p-3"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />

                <p className="text-sm text-danger">
                  {error}
                </p>
              </div>
            )}


            {/* VALIDATION FEEDBACK */}

            {!error &&
              validation &&
              !validation.success &&
              !isSubmitting && (
                <p
                  aria-live="polite"
                  className="text-xs text-danger"
                >
                  {validation.error}
                </p>
              )}


            {/* CHANGE STATUS */}

            {!error &&
              validation?.success &&
              !isSubmitting && (
                <p
                  aria-live="polite"
                  className="text-xs text-muted"
                >
                  {hasChanges
                    ? "You have unsaved changes."
                    : "No changes have been made."}
                </p>
              )}


            {/* ACTION BUTTONS */}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetForm}
                disabled={!hasChanges || isSubmitting || disabled}
                className="text-sm font-medium text-muted transition hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reset changes
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={isSubmitting}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-foreground transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={!canSubmit}
                  aria-busy={isSubmitting}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />

                      Saving changes...
                    </>
                  ) : (
                    <>
                      <Save className="size-4" />

                      Save changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}