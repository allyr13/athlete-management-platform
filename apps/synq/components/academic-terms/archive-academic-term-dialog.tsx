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
  Archive,
  ArchiveRestore,
  Building2,
  CalendarDays,
  Info,
  Loader2,
  X,
} from "lucide-react";

import {
  formatAcademicTermDate,
  type AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  setAcademicTermArchived,
} from "../../app/(workspace)/academic-terms/actions";

type ArchiveAcademicTermDialogProps = {
  term: AcademicTerm;
  organizationId: string;
  organizationName: string;
};

export function ArchiveAcademicTermDialog({
  term,
  organizationId,
  organizationName,
}: ArchiveAcademicTermDialogProps) {
  const router = useRouter();
  const id = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const isRestoring = term.isArchived;

  const Icon = isRestoring
    ? ArchiveRestore
    : Archive;

  const actionLabel = isRestoring
    ? "Restore"
    : "Archive";

  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function openDialog() {
    if (submittingRef.current) {
      return;
    }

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
  }

  // =======================================================
  // ARCHIVE OR RESTORE
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setError(null);

    try {
      const result =
        await setAcademicTermArchived(
          organizationId,
          term.id,
          !term.isArchived
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();

      router.refresh();
    } catch {
      setError(
        `Unable to confirm academic term ${
          isRestoring
            ? "restoration"
            : "archival"
        }. Refresh the page before trying again.`
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {/* ACTION BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        aria-label={`${actionLabel} ${term.name}`}
        className={`
          inline-flex h-8 items-center
          justify-center gap-1.5
          rounded-lg border border-border
          bg-surface px-3
          text-xs font-medium
          transition-colors
          focus-visible:outline-none
          focus-visible:ring-2
          ${
            isRestoring
              ? `
                text-primary
                hover:border-primary/30
                hover:bg-primary-soft
                focus-visible:ring-primary/30
              `
              : `
                text-muted
                hover:border-warning/30
                hover:bg-warning/5
                hover:text-warning
                focus-visible:ring-warning/30
              `
          }
        `}
      >
        <Icon className="h-3.5 w-3.5" />

        {actionLabel}
      </button>

      {/* CONFIRMATION DIALOG */}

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
          max-w-lg overflow-hidden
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
          {/* HEADER */}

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
                className={`
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl
                  ${
                    isRestoring
                      ? "bg-primary-soft text-primary"
                      : "bg-warning/10 text-warning"
                  }
                `}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <h2
                  id={`${id}-title`}
                  className="text-lg font-semibold text-foreground"
                >
                  {actionLabel} academic term
                </h2>

                <p
                  id={`${id}-description`}
                  className="mt-1 text-sm text-muted"
                >
                  {isRestoring
                    ? "Return this term to your academic calendar."
                    : "Remove this term from your default academic calendar."}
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

          {/* BODY */}

          <div
            className="
              min-h-0 flex-1 space-y-4
              overflow-y-auto overscroll-contain
              px-5 py-5 sm:px-6
            "
          >
            {/* ERROR MESSAGE */}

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

            {/* CONFIRMATION MESSAGE */}

            <p className="text-sm leading-relaxed text-foreground">
              Are you sure you want to{" "}
              {actionLabel.toLowerCase()}{" "}
              <span className="font-semibold">
                {term.name}
              </span>
              ?
            </p>

            {/* TERM INFORMATION */}

            <div
              className="
                space-y-3 rounded-xl
                border border-border
                bg-muted/5 p-4
              "
            >
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-foreground">
                    {term.name}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {formatAcademicTermDate(
                      term.startDate
                    )}
                    {" – "}
                    {formatAcademicTermDate(
                      term.endDate
                    )}
                  </p>
                </div>
              </div>

              <div className="border-t border-border" />

              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 shrink-0 text-muted" />

                <p className="break-words text-xs text-muted">
                  {organizationName}
                </p>
              </div>
            </div>

            {/* OPERATION DETAILS */}

            <div
              className={`
                flex items-start gap-2
                rounded-lg px-3 py-3
                ${
                  isRestoring
                    ? "bg-primary-soft"
                    : "border border-warning/20 bg-warning/5"
                }
              `}
            >
              <Info
                className={`
                  mt-0.5 h-4 w-4 shrink-0
                  ${
                    isRestoring
                      ? "text-primary"
                      : "text-warning"
                  }
                `}
              />

              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  {isRestoring
                    ? "What happens when you restore this term?"
                    : "What happens when you archive this term?"}
                </p>

                {isRestoring ? (
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted">
                    <li>
                      The term returns to the default
                      academic calendar.
                    </li>

                    <li>
                      Its status is recalculated
                      based on its dates.
                    </li>

                    <li>
                      Authorized administrators can
                      edit the term again.
                    </li>
                  </ul>
                ) : (
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted">
                    <li>
                      The term is hidden from the
                      default academic calendar.
                    </li>

                    <li>
                      The term remains accessible
                      through the Archived filter.
                    </li>

                    <li>
                      Editing is disabled until
                      the term is restored.
                    </li>

                    <li>
                      No academic term information
                      is permanently deleted.
                    </li>
                  </ul>
                )}
              </div>
            </div>

            {/* CURRENT TERM WARNING */}

            {!isRestoring &&
              term.status === "current" && (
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
                      This academic term is currently in progress
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Verify that you intend to archive
                      an ongoing academic term.
                    </p>
                  </div>
                </div>
              )}

            <p className="text-xs leading-relaxed text-muted">
              This change applies across all authorized
              SynQ teams within your organization.
            </p>
          </div>

          {/* FOOTER */}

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
              disabled={isSubmitting}
              className={`
                inline-flex h-10 items-center
                justify-center gap-2
                rounded-lg px-4
                text-sm font-medium
                transition-colors
                disabled:cursor-not-allowed
                disabled:opacity-50
                ${
                  isRestoring
                    ? `
                      bg-primary text-primary-foreground
                      hover:bg-primary-hover
                    `
                    : `
                      bg-warning text-white
                      hover:opacity-90
                    `
                }
              `}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />

                  {isRestoring
                    ? "Restoring..."
                    : "Archiving..."}
                </>
              ) : (
                <>
                  <Icon className="h-4 w-4" />

                  {actionLabel} academic term
                </>
              )}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}