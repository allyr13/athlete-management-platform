"use client";

import {
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  AlertCircle,
  CalendarClock,
  Loader2,
  Plus,
  X,
} from "lucide-react";

import {
  createAthleteAvailability,
} from "../../app/(workspace)/availability/actions";

import {
  AthleteAvailabilityForm,
} from "./athlete-availability-form";

import {
  createInitialAvailabilityForm,
  getAvailabilityFormSummary,
  toCreateAvailabilityFormValues,
  validateAvailabilityForm,
} from "../../lib/athlete-availability-form";

import type {
  AvailabilityFormValues,
} from "../../lib/athlete-availability-form";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AddAvailabilityDialogProps = {
  teamId: string;

  teamAthleteId: string;

  athleteName: string;

  today: string;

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

export function AddAvailabilityDialog({

  teamId,

  teamAthleteId,

  athleteName,

  today,

  academicTerm = null,

  disabled = false,

}: AddAvailabilityDialogProps) {

  const router = useRouter();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef =
    useRef(false);

  const [values, setValues] =
    useState<AvailabilityFormValues | null>(
      null
    );

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);


  // =======================================================
  // FORM VALIDATION
  // =======================================================

  const validation =

    values === null

      ? null

      : validateAvailabilityForm(
          values,
          "create"
        );

  const summary =

    values === null

      ? null

      : getAvailabilityFormSummary(
          values,
          "create"
        );

  const canSubmit =

    !disabled &&

    !isSubmitting &&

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
      createInitialAvailabilityForm(
        today
      )
    );

    setError(null);

    dialogRef.current?.showModal();

  }


  // =======================================================
  // RESET DIALOG STATE
  // =======================================================

  function resetDialogState(): void {

    setValues(null);

    setError(null);

    setIsSubmitting(false);

  }


  // =======================================================
  // CLOSE DIALOG
  // =======================================================

  function handleClose(): void {

    if (submittingRef.current) {

      return;

    }

    dialogRef.current?.close();

    resetDialogState();

  }


  // =======================================================
  // UPDATE FORM VALUES
  // =======================================================

  function handleValuesChange(
    nextValues: AvailabilityFormValues
  ): void {

    if (submittingRef.current) {

      return;

    }

    setValues(nextValues);

    setError(null);

  }


  // =======================================================
  // SUBMIT AVAILABILITY
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {

    event.preventDefault();


    // PREVENT DUPLICATE SUBMISSIONS

    if (

      disabled ||

      submittingRef.current ||

      values === null

    ) {

      return;

    }


    // VALIDATE CURRENT FORM

    const currentValidation =
      validateAvailabilityForm(

        values,

        "create"

      );

    if (!currentValidation.success) {

      setError(
        currentValidation.error
      );

      return;

    }


    // LOCK SUBMISSION

    submittingRef.current = true;

    setIsSubmitting(true);

    setError(null);


    try {

      // NORMALIZE FORM VALUES

      const normalizedValues =
        toCreateAvailabilityFormValues(
          values
        );


      // EXECUTE SERVER ACTION

      const result =
        await createAthleteAvailability(

          teamId,

          {

            teamAthleteId,

            ...normalizedValues,

          }

        );


      // HANDLE SERVER VALIDATION ERRORS

      if (!result.success) {

        setError(
          result.error
        );

        return;

      }


      // CLOSE SUCCESSFUL DIALOG

      dialogRef.current?.close();

      resetDialogState();


      // REFRESH SERVER COMPONENTS

      router.refresh();

    } catch {

      setError(

        "Unable to confirm whether availability was created. Close the dialog and refresh the page before attempting to create the rule again."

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

      {/* ============================================= */}
      {/* ADD AVAILABILITY TRIGGER */}
      {/* ============================================= */}

      <button

        type="button"

        disabled={disabled}

        onClick={handleOpen}

        className="
          inline-flex min-h-10 items-center
          justify-center gap-2 rounded-lg
          bg-primary px-4 py-2.5
          text-sm font-semibold
          text-primary-foreground
          transition-colors
          hover:bg-primary-hover
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-primary
          focus-visible:ring-offset-2
          disabled:cursor-not-allowed
          disabled:opacity-50
        "

      >

        <Plus className="h-4 w-4" />

        Add availability

      </button>


      {/* ============================================= */}
      {/* AVAILABILITY DIALOG */}
      {/* ============================================= */}

      <dialog

        ref={dialogRef}

        aria-labelledby={`add-availability-title-${teamAthleteId}`}

        aria-describedby={`add-availability-description-${teamAthleteId}`}

        onCancel={(event) => {

          event.preventDefault();

          handleClose();

        }}

        onClose={() => {

          if (!submittingRef.current) {

            resetDialogState();

          }

        }}

        className="
          fixed inset-0 m-auto
          max-h-[90dvh]
          w-[calc(100%-2rem)]
          max-w-2xl overflow-hidden
          rounded-2xl border border-border
          bg-surface p-0 text-foreground
          shadow-2xl
          backdrop:bg-black/50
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

            {/* ========================================= */}
            {/* DIALOG HEADER */}
            {/* ========================================= */}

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

                  <CalendarClock className="h-5 w-5" />

                </div>

                <div className="min-w-0">

                  <h2

                    id={`add-availability-title-${teamAthleteId}`}

                    className="
                      text-lg font-semibold
                      text-foreground
                    "

                  >

                    Add availability

                  </h2>

                  <p

                    id={`add-availability-description-${teamAthleteId}`}

                    className="mt-1 text-sm text-muted"

                  >

                    Configure an availability rule for{" "}

                    <span className="
                      font-medium text-foreground
                    ">

                      {athleteName}

                    </span>

                    .

                  </p>

                </div>

              </div>


              {/* CLOSE BUTTON */}

              <button

                type="button"

                aria-label="Close add availability dialog"

                disabled={isSubmitting}

                onClick={handleClose}

                className="
                  flex h-8 w-8 shrink-0
                  items-center justify-center
                  rounded-lg text-muted
                  transition-colors
                  hover:bg-background
                  hover:text-foreground
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "

              >

                <X className="h-5 w-5" />

              </button>

            </header>


            {/* ========================================= */}
            {/* SCROLLABLE FORM CONTENT */}
            {/* ========================================= */}

            <div className="
              min-h-0 flex-1
              overflow-y-auto
              px-5 py-5 sm:px-6
            ">

              <AthleteAvailabilityForm

                values={values}

                mode="create"

                onChange={handleValuesChange}

                academicTerm={academicTerm}

                disabled={isSubmitting || disabled}

              />

            </div>


            {/* ========================================= */}
            {/* DIALOG FOOTER */}
            {/* ========================================= */}

            <footer className="
              shrink-0 space-y-3
              border-t border-border
              bg-surface px-5 py-4
              sm:px-6
            ">

              {/* SERVER ERROR */}

              {error && (

                <div

                  role="alert"

                  className="
                    flex items-start gap-2
                    rounded-lg border
                    border-danger/30
                    bg-danger/5 p-3
                  "

                >

                  <AlertCircle className="
                    mt-0.5 h-4 w-4
                    shrink-0 text-danger
                  " />

                  <p className="
                    text-sm text-danger
                  ">

                    {error}

                  </p>

                </div>

              )}


              {/* MULTIPLE RECORD INFORMATION */}

              {validation?.success &&

                summary !== null &&

                summary.recordsToSave > 1 && (

                  <p className="text-xs text-muted">

                    This operation will create{" "}

                    <span className="
                      font-semibold text-foreground
                    ">

                      {summary.recordsToSave} availability rules

                    </span>

                    , one for each selected weekday.

                  </p>

                )}


              {/* ACTION BUTTONS */}

              <div className="
                flex flex-col-reverse gap-2
                sm:flex-row
                sm:items-center
                sm:justify-end
              ">

                <button

                  type="button"

                  disabled={isSubmitting}

                  onClick={handleClose}

                  className="
                    inline-flex min-h-10
                    items-center justify-center
                    rounded-lg border border-border
                    bg-surface px-4 py-2.5
                    text-sm font-medium
                    text-foreground
                    transition-colors
                    hover:bg-background
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "

                >

                  Cancel

                </button>

                <button

                  type="submit"

                  disabled={!canSubmit}

                  className="
                    inline-flex min-h-10
                    items-center justify-center
                    gap-2 rounded-lg
                    bg-primary px-4 py-2.5
                    text-sm font-semibold
                    text-primary-foreground
                    transition-colors
                    hover:bg-primary-hover
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "

                >

                  {isSubmitting ? (

                    <>

                      <Loader2 className="
                        h-4 w-4 animate-spin
                      " />

                      Creating availability...

                    </>

                  ) : (

                    <>

                      <Plus className="h-4 w-4" />

                      {summary !== null &&

                        summary.recordsToSave > 1

                        ? `Create ${summary.recordsToSave} rules`

                        : "Create availability"}

                    </>

                  )}

                </button>

              </div>

            </footer>

          </form>

        )}

      </dialog>

    </>

  );

}