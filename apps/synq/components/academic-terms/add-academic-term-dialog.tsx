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
  CalendarPlus,
  Info,
  Loader2,
  Plus,
  X,
} from "lucide-react";

import {
  createAcademicTerm,
} from "../../app/(workspace)/academic-terms/actions";

import {
  academicTermInputSchema,
  EMPTY_ACADEMIC_TERM_FORM,
  type AcademicTermFormValues,
} from "../../lib/academic-term-validation";

import {
  AcademicTermForm,
} from "./academic-term-form";

type AddAcademicTermDialogProps = {
  organizationId: string;
  organizationName: string;
};

export function AddAcademicTermDialog({
  organizationId,
  organizationName,
}: AddAcademicTermDialogProps) {
  const router = useRouter();
  const id = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [values, setValues] =
    useState<AcademicTermFormValues>({
      ...EMPTY_ACADEMIC_TERM_FORM,
    });

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const validation =
    academicTermInputSchema.safeParse(values);

  const canSubmit =
    validation.success &&
    !isSubmitting;

  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function openDialog() {
    if (submittingRef.current) {
      return;
    }

    setValues({
      ...EMPTY_ACADEMIC_TERM_FORM,
    });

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

    setValues({
      ...EMPTY_ACADEMIC_TERM_FORM,
    });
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
  // CREATE ACADEMIC TERM
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) {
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
        await createAcademicTerm(
          organizationId,
          parsed.data
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      // Creation confirmed by the server.

      dialogRef.current?.close();

      setValues({
        ...EMPTY_ACADEMIC_TERM_FORM,
      });

      router.refresh();
    } catch {
      setError(
        "Unable to confirm academic term creation. Refresh the page before trying again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {/* ADD TERM BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        className="
          inline-flex h-10 items-center
          justify-center gap-2
          rounded-lg bg-primary
          px-4 text-sm font-medium
          text-primary-foreground
          transition-colors
          hover:bg-primary-hover
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-primary/30
        "
      >
        <Plus className="h-4 w-4" />

        Add term
      </button>

      {/* CREATE DIALOG */}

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
            <div className="flex items-start gap-3">
              <div
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl bg-primary-soft
                  text-primary
                "
              >
                <CalendarPlus className="h-5 w-5" />
              </div>

              <div>
                <h2
                  id={`${id}-title`}
                  className="text-lg font-semibold text-foreground"
                >
                  Add academic term
                </h2>

                <p
                  id={`${id}-description`}
                  className="mt-1 text-sm text-muted"
                >
                  Create a new academic scheduling period.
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

          {/* SCROLLABLE DIALOG BODY */}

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
              <Building2
                className="
                  h-4 w-4 shrink-0
                  text-primary
                "
              />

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

            {/* FORM FIELDS */}

            <AcademicTermForm
              values={values}
              onChange={handleFormChange}
              disabled={isSubmitting}
            />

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
                This academic term will be available
                to all authorized SynQ teams within
                your organization.
              </p>
            </div>
          </div>

          {/* DIALOG FOOTER */}

          <div
            className="
              flex shrink-0 flex-col-reverse
              gap-2 border-t border-border
              bg-surface px-5 py-4
              sm:flex-row sm:justify-end
              sm:px-6
            "
          >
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

                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />

                  Create academic term
                </>
              )}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}