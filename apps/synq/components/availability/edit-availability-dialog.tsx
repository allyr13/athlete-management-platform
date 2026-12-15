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
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  X,
} from "lucide-react";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import {
  updateAthleteAvailability,
} from "../../app/(workspace)/availability/actions";

import {
  AthleteAvailabilityForm,
} from "./athlete-availability-form";

import {
  createEditAvailabilityForm,
  toUpdateAvailabilityFormValues,
  validateAvailabilityForm,
} from "../../lib/athlete-availability-form";

import {
  getAvailabilityFormValues,
  hasAvailabilityChanges,
} from "../../lib/athlete-availability-validation";

import type {
  AvailabilityFormValues,
} from "../../lib/athlete-availability-form";


// =========================================================
// COMPONENT PROPS
// =========================================================

type EditAvailabilityDialogProps = {
  availability: AthleteAvailability;
  teamId: string;
  athleteName: string;

  academicTerm?: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;

  disabled?: boolean;
};


// =========================================================
// MAIN COMPONENT
// =========================================================

export function EditAvailabilityDialog({
  availability,
  teamId,
  athleteName,
  academicTerm = null,
  disabled = false,
}: EditAvailabilityDialogProps) {

  const router = useRouter();

  const dialogId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [values, setValues] =
    useState<AvailabilityFormValues | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [requiresRefresh, setRequiresRefresh] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);


  // =======================================================
  // VALIDATION AND CHANGE DETECTION
  // =======================================================

  const validation =
    values === null
      ? null
      : validateAvailabilityForm(values, "edit");

  const originalValues =
    getAvailabilityFormValues(availability);

  const hasChanges =
    values !== null &&
    hasAvailabilityChanges(
      originalValues,
      toUpdateAvailabilityFormValues(values)
    );

  const canSubmit =
    !disabled &&
    !isSubmitting &&
    !requiresRefresh &&
    hasChanges &&
    validation?.success === true;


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

    setValues(
      createEditAvailabilityForm(availability)
    );

    setError(null);

    setRequiresRefresh(false);

    dialogRef.current?.showModal();

  }


  // =======================================================
  // RESET STATE
  // =======================================================

  function resetDialogState(): void {

    setValues(null);

    setError(null);

    setIsSubmitting(false);

    setRequiresRefresh(false);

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

    resetDialogState();

  }


  // =======================================================
  // RESET FORM VALUES
  // =======================================================

  function handleReset(): void {

    if (
      submittingRef.current ||
      requiresRefresh
    ) {
      return;
    }

    setValues(
      createEditAvailabilityForm(availability)
    );

    setError(null);

  }


  // =======================================================
  // HANDLE FORM CHANGES
  // =======================================================

  function handleValuesChange(
    nextValues: AvailabilityFormValues
  ): void {

    if (
      submittingRef.current ||
      requiresRefresh
    ) {
      return;
    }

    setValues(nextValues);

    setError(null);

  }


  // =======================================================
  // SUBMIT UPDATE
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {

    event.preventDefault();

    if (
      disabled ||
      submittingRef.current ||
      requiresRefresh ||
      values === null
    ) {
      return;
    }

    const currentValidation =
      validateAvailabilityForm(
        values,
        "edit"
      );

    if (!currentValidation.success) {

      setError(currentValidation.error);

      return;

    }

    const normalizedValues =
      toUpdateAvailabilityFormValues(values);

    if (
      !hasAvailabilityChanges(
        originalValues,
        normalizedValues
      )
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);

    setError(null);

    try {

      const result =
        await updateAthleteAvailability(
          teamId,
          {
            availabilityId: availability.id,
            ...normalizedValues,
          }
        );

      if (!result.success) {

        setError(result.error);

        return;

      }

      dialogRef.current?.close();

      resetDialogState();

      router.refresh();

    } catch {

      setRequiresRefresh(true);

      setError(
        "Unable to confirm whether the rule was updated. Close this dialog to refresh the page before trying again."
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

      {/* EDIT TRIGGER */}

      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        title="Edit availability"
        aria-label={`Edit ${availability.title}`}
        className="
          inline-flex min-h-9 items-center
          justify-center gap-2 rounded-lg
          border border-border bg-surface
          px-3 py-2 text-sm font-medium
          text-foreground transition-colors
          hover:border-primary hover:text-primary
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >

        <Pencil className="h-4 w-4" />

        Edit

      </button>


      {/* EDIT DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
        onCancel={(event) => {
          event.preventDefault();
          handleClose();
        }}
        className="
          fixed inset-0 m-auto
          max-h-[90dvh]
          w-[calc(100%-2rem)]
          max-w-2xl overflow-hidden
          rounded-2xl border border-border
          bg-surface p-0 text-foreground
          shadow-2xl backdrop:bg-black/50
        "
      >

        {values !== null && (

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-busy={isSubmitting}
            className="
              flex max-h-[90dvh]
              min-h-0 flex-col
            "
          >

            {/* HEADER */}

            <header className="
              flex shrink-0 items-start
              justify-between gap-4
              border-b border-border
              px-5 py-4 sm:px-6
            ">

              <div className="flex min-w-0 items-start gap-3">

                <div className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl bg-primary/10
                  text-primary
                ">

                  <Pencil className="h-5 w-5" />

                </div>

                <div className="min-w-0">

                  <h2
                    id={`${dialogId}-title`}
                    className="text-lg font-semibold"
                  >

                    Edit availability

                  </h2>

                  <p
                    id={`${dialogId}-description`}
                    className="mt-1 text-sm text-muted"
                  >

                    Update {availability.title} for{" "}

                    <span className="font-medium text-foreground">
                      {athleteName}
                    </span>.

                  </p>

                </div>

              </div>

              <button
                type="button"
                aria-label="Close edit dialog"
                disabled={isSubmitting}
                onClick={handleClose}
                className="
                  flex h-8 w-8 shrink-0
                  items-center justify-center
                  rounded-lg text-muted
                  hover:bg-background
                  hover:text-foreground
                  disabled:opacity-40
                "
              >

                <X className="h-5 w-5" />

              </button>

            </header>


            {/* FORM CONTENT */}

            <div className="
              min-h-0 flex-1 space-y-4
              overflow-y-auto px-5 py-5 sm:px-6
            ">

              {!availability.isActive && (

                <div className="
                  flex items-start gap-2
                  rounded-lg border border-warning/30
                  bg-warning/5 p-3
                ">

                  <AlertCircle className="
                    mt-0.5 h-4 w-4
                    shrink-0 text-warning
                  " />

                  <p className="text-xs text-muted">

                    This rule is currently disabled.
                    Editing it will not reactivate it.

                  </p>

                </div>

              )}

              <AthleteAvailabilityForm
                values={values}
                mode="edit"
                onChange={handleValuesChange}
                academicTerm={academicTerm}
                disabled={
                  disabled ||
                  isSubmitting ||
                  requiresRefresh
                }
              />

            </div>


            {/* FOOTER */}

            <footer className="
              shrink-0 space-y-3
              border-t border-border
              bg-surface px-5 py-4 sm:px-6
            ">

              {error && (

                <div
                  role="alert"
                  className="
                    flex items-start gap-2
                    rounded-lg border border-danger/30
                    bg-danger/5 p-3
                  "
                >

                  <AlertCircle className="
                    mt-0.5 h-4 w-4
                    shrink-0 text-danger
                  " />

                  <p className="text-sm text-danger">
                    {error}
                  </p>

                </div>

              )}

              {!hasChanges && !error && (

                <p className="text-xs text-muted">

                  No changes have been made.

                </p>

              )}

              <div className="
                flex flex-col gap-2
                sm:flex-row sm:items-center
                sm:justify-between
              ">

                <button
                  type="button"
                  disabled={
                    !hasChanges ||
                    isSubmitting ||
                    requiresRefresh ||
                    disabled
                  }
                  onClick={handleReset}
                  className="
                    inline-flex min-h-10 items-center
                    justify-center gap-2 rounded-lg
                    px-3 py-2 text-sm font-medium
                    text-muted hover:bg-background
                    hover:text-foreground
                    disabled:opacity-40
                  "
                >

                  <RotateCcw className="h-4 w-4" />

                  Reset changes

                </button>

                <div className="
                  flex flex-col-reverse gap-2
                  sm:flex-row
                ">

                  <button
                    type="button"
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
                    type="submit"
                    disabled={!canSubmit}
                    className="
                      inline-flex min-h-10 items-center
                      justify-center gap-2 rounded-lg
                      bg-primary px-4 py-2.5
                      text-sm font-semibold
                      text-primary-foreground
                      hover:bg-primary-hover
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >

                    {isSubmitting ? (

                      <>

                        <Loader2 className="h-4 w-4 animate-spin" />

                        Saving changes...

                      </>

                    ) : (

                      <>

                        <Save className="h-4 w-4" />

                        Save changes

                      </>

                    )}

                  </button>

                </div>

              </div>

            </footer>

          </form>

        )}

      </dialog>

    </>

  );

}