"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  CalendarRange,
  GraduationCap,
  Loader2,
  Plus,
  X,
} from "lucide-react";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import {
  createEmptyGroupedClassForm,
  validateGroupedAthleteClassForm,
} from "../../lib/class-meeting-groups";

import type {
  GroupedAthleteClassFormValues,
} from "../../lib/class-meeting-groups";

import {
  createAthleteClass,
} from "../../app/(workspace)/class-schedules/actions";

import {
  AthleteClassForm,
} from "./athlete-class-form";


// =========================================================
// PROPS
// =========================================================

type AddAthleteClassDialogProps = {
  teamId: string;

  teamAthleteId: string;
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

export function AddAthleteClassDialog({
  teamId,

  teamAthleteId,
  athleteName,

  academicTermId,
  academicTermName,

  termStartDate,
  termEndDate,

  disabled = false,
}: AddAthleteClassDialogProps) {
  const router = useRouter();

  const titleId = useId();
  const descriptionId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [values, setValues] =
    useState<GroupedAthleteClassFormValues>({
      courseName: "",
      courseCode: "",
      deliveryMode: "in_person",
      notes: "",
      meetingGroups: [],
    });

  const [error, setError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);


  // =======================================================
  // FORM VALIDATION
  // =======================================================

  const validation =
    validateGroupedAthleteClassForm(
      values,
      termStartDate,
      termEndDate
    );

  const canSubmit =
    !disabled &&
    !isSubmitting &&
    validation.success;


  // =======================================================
  // RESET FORM
  // =======================================================

  function resetForm() {
    setValues(
      createEmptyGroupedClassForm(
        termStartDate,
        termEndDate
      )
    );

    setError(null);
  }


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

    resetForm();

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
      submittingRef.current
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

    submittingRef.current = true;

    setIsSubmitting(true);

    try {
      const result =
        await createAthleteClass(
          teamId,
          {
            teamAthleteId,

            academicTermId,

            ...parsed.data,
          }
        );

      if (!result.success) {
        setError(result.error);

        return;
      }

      // Close only after the database
      // confirms successful creation.

      dialogRef.current?.close();

      setError(null);

      router.refresh();
    } catch {
      setError(
        "Unable to confirm that the class was saved. " +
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
      {/* OPEN DIALOG BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        disabled={disabled || isSubmitting}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="size-4" />

        Add class
      </button>


      {/* CLASS CREATION DIALOG */}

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
                <GraduationCap className="size-5" />
              </div>

              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-lg font-semibold text-foreground"
                >
                  Add class
                </h2>

                <p
                  id={descriptionId}
                  className="mt-1 text-sm text-muted"
                >
                  Add a course to the athlete&apos;s
                  academic schedule.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeDialog}
              disabled={isSubmitting}
              aria-label="Close add class dialog"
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

            <AthleteClassForm
              values={values}
              termStartDate={termStartDate}
              termEndDate={termEndDate}
              onChange={handleFormChange}
              disabled={isSubmitting || disabled}
            />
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
              !validation.success &&
              !isSubmitting &&
              values.courseName.trim().length > 0 && (
                <p
                  aria-live="polite"
                  className="text-xs text-muted"
                >
                  {validation.error}
                </p>
              )}


            {/* ACTION BUTTONS */}

            <div className="flex flex-wrap items-center justify-end gap-3">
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

                    Creating class...
                  </>
                ) : (
                  <>
                    <Plus className="size-4" />

                    Create class
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}