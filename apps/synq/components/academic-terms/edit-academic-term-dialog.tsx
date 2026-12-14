"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  Building2,
  CalendarCog,
  Info,
  Loader2,
  Pencil,
  Save,
  X,
} from "lucide-react";

import type {
  AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  updateAcademicTerm,
} from "../../app/(workspace)/academic-terms/actions";

import {
  academicTermInputSchema,
  type AcademicTermFormValues,
} from "../../lib/academic-term-validation";

import {
  AcademicTermForm,
} from "./academic-term-form";

type EditAcademicTermDialogProps = {
  term: AcademicTerm;
  organizationId: string;
  organizationName: string;
};

function getInitialValues(
  term: AcademicTerm
): AcademicTermFormValues {
  return {
    name: term.name,
    termType: term.termType,
    startDate: term.startDate,
    endDate: term.endDate,
    description: term.description ?? "",
  };
}

function haveValuesChanged(
  original: AcademicTermFormValues,
  updated: AcademicTermFormValues
): boolean {
  return (
    original.name.trim() !== updated.name.trim() ||
    original.termType !== updated.termType ||
    original.startDate !== updated.startDate ||
    original.endDate !== updated.endDate ||
    original.description.trim() !==
      updated.description.trim()
  );
}

export function EditAcademicTermDialog({
  term,
  organizationId,
  organizationName,
}: EditAcademicTermDialogProps) {
  const router = useRouter();
  const id = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [values, setValues] =
    useState<AcademicTermFormValues>(
      () => getInitialValues(term)
    );

  const [originalValues, setOriginalValues] =
    useState<AcademicTermFormValues>(
      () => getInitialValues(term)
    );

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const validation =
    academicTermInputSchema.safeParse(values);

  const hasChanges = haveValuesChanged(
    originalValues,
    values
  );

  const datesChanged =
    originalValues.startDate !== values.startDate ||
    originalValues.endDate !== values.endDate;

  const canSubmit =
    !term.isArchived &&
    hasChanges &&
    validation.success &&
    !isSubmitting;

  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function openDialog() {
    if (
      submittingRef.current ||
      term.isArchived
    ) {
      return;
    }

    const initialValues =
      getInitialValues(term);

    setOriginalValues(initialValues);
    setValues(initialValues);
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

    setValues(originalValues);
    setError(null);
  }

  // =======================================================
  // RESET FORM
  // =======================================================

  function resetForm() {
    if (submittingRef.current) {
      return;
    }

    setValues({
      ...originalValues,
    });

    setError(null);
  }

  // =======================================================
  // UPDATE FORM
  // =======================================================

  function handleFormChange(
    nextValues: AcademicTermFormValues
  ) {
    setValues(nextValues);

    if (error) {
      setError(null);
    }
  }

  // =======================================================
  // SAVE ACADEMIC TERM
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      term.isArchived ||
      !hasChanges
    ) {
      return;
    }

    const parsed =
      academicTermInputSchema.safeParse(values);

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Enter valid academic term information."
      );

      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setError(null);

    try {
      const result =
        await updateAcademicTerm(
          organizationId,
          {
            termId: term.id,
            ...parsed.data,
          }
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      setOriginalValues(parsed.data);
      setValues(parsed.data);

      dialogRef.current?.close();

      router.refresh();
    } catch {
      setError(
        "Unable to confirm academic term update. Refresh the page before trying again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (term.isArchived) {
    return null;
  }

  return (
    <>
      {/* EDIT BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        aria-label={`Edit ${term.name}`}
        className="
          inline-flex h-8 items-center
          justify-center gap-1.5
          rounded-lg border border-border
          bg-surface px-3
          text-xs font-medium text-foreground
          transition-colors
          hover:border-primary/30
          hover:bg-primary-soft
          hover:text-primary
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-primary/30
        "
      >
        <Pencil className="h-3.5 w-3.5" />

        Edit
      </button>

      {/* EDIT DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        className="
          fixed inset-0 m-auto
          max-h-[calc(100dvh-2rem)]
          w-[calc(100%-2rem)]
          max-w-xl overflow-hidden
          rounded-2xl border border-border
          bg-surface p-0
          text-foreground shadow-xl
          backdrop:bg-black/50
        "
      >
        <form
          onSubmit={handleSubmit}
          aria-busy={isSubmitting}
          className="
            flex max-h-[calc(100dvh-2rem)]
            min-h-0 flex-col
          "
        >
          {/* DIALOG HEADER */}

          <div
            className="
              flex shrink-0 items-start
              justify-between gap-4
              border-b border-border
              px-5 py-5 sm:px-6
            "
          >
            <div className="flex min-w-0 items-start gap-3">
              <div
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl bg-primary-soft
                  text-primary
                "
              >
                <CalendarCog className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <h2
                  id={`${id}-title`}
                  className="text-lg font-semibold text-foreground"
                >
                  Edit academic term
                </h2>

                <p
                  id={`${id}-description`}
                  className="mt-1 break-words text-sm text-muted"
                >
                  Update information for {term.name}.
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close dialog"
              disabled={isSubmitting}
              onClick={closeDialog}
              className="
                rounded-lg p-2 text-muted
                transition-colors
                hover:bg-muted/10
                hover:text-foreground
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* SCROLLABLE BODY */}

          <div
            className="
              min-h-0 flex-1 space-y-5
              overflow-y-auto overscroll-contain
              px-5 py-5 sm:px-6
            "
          >
            {/* ORGANIZATION CONTEXT */}

            <div
              className="
                flex items-center gap-2
                rounded-lg border border-border
                bg-muted/5 px-3 py-3
              "
            >
              <Building2 className="h-4 w-4 shrink-0 text-primary" />

              <div className="min-w-0">
                <p className="text-xs text-muted">
                  Organization
                </p>

                <p className="break-words text-sm font-medium text-foreground">
                  {organizationName}
                </p>
              </div>
            </div>

            {/* SUBMISSION ERROR */}

            {error && (
              <div
                role="alert"
                className="
                  flex items-start gap-2
                  rounded-lg border border-danger/20
                  bg-danger/5 px-3 py-3
                  text-sm text-danger
                "
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                <p>{error}</p>
              </div>
            )}

            {/* REUSABLE FORM */}

            <AcademicTermForm
              values={values}
              onChange={handleFormChange}
              disabled={isSubmitting}
            />

            {/* DATE CHANGE WARNING */}

            {datesChanged && (
              <div
                className="
                  flex items-start gap-2
                  rounded-lg border border-warning/20
                  bg-warning/5 px-3 py-3
                "
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

                <div>
                  <p className="text-xs font-semibold text-warning">
                    Academic term dates changed
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Changing the start or end date
                    may affect scheduling periods
                    across your organization.
                  </p>
                </div>
              </div>
            )}

            {/* ORGANIZATION-WIDE NOTICE */}

            <div
              className="
                flex items-start gap-2
                rounded-lg bg-primary-soft
                px-3 py-3
              "
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

              <p className="text-xs leading-relaxed text-muted">
                Changes to this academic term apply
                to all authorized SynQ teams within
                your organization.
              </p>
            </div>
          </div>

          {/* DIALOG FOOTER */}

          <div
            className="
              flex shrink-0 flex-col gap-3
              border-t border-border bg-surface
              px-5 py-4 sm:px-6
            "
          >
            <div className="flex items-center justify-between gap-3">
              <p
                aria-live="polite"
                className="text-xs text-muted"
              >
                {hasChanges
                  ? "Unsaved changes"
                  : "No changes made"}
              </p>

              {hasChanges && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSubmitting}
                  className="
                    text-xs font-medium text-primary
                    hover:underline
                    disabled:opacity-50
                  "
                >
                  Reset changes
                </button>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDialog}
                disabled={isSubmitting}
                className="
                  inline-flex h-10 items-center
                  justify-center rounded-lg
                  border border-border bg-surface
                  px-4 text-sm font-medium
                  text-foreground
                  transition-colors
                  hover:bg-muted/10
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
                  inline-flex h-10 items-center
                  justify-center gap-2
                  rounded-lg bg-primary px-4
                  text-sm font-medium
                  text-primary-foreground
                  transition-colors
                  hover:bg-primary-hover
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />

                    Saving...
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
        </form>
      </dialog>
    </>
  );
}