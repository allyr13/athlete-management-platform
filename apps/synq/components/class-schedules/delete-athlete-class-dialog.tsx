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
  AlertTriangle,
  CalendarRange,
  GraduationCap,
  Loader2,
  Trash2,
  X,
} from "lucide-react";

import type {
  AthleteClass,
} from "@repo/supabase/types/class-schedules";

import {
  deleteAthleteClass,
} from "../../app/(workspace)/class-schedules/actions";


// =========================================================
// PROPS
// =========================================================

type DeleteAthleteClassDialogProps = {
  athleteClass: AthleteClass;

  teamId: string;
  athleteName: string;

  academicTermId: string;
  academicTermName: string;

  disabled?: boolean;
};


// =========================================================
// COMPONENT
// =========================================================

export function DeleteAthleteClassDialog({
  athleteClass,

  teamId,
  athleteName,

  academicTermId,
  academicTermName,

  disabled = false,
}: DeleteAthleteClassDialogProps) {
  const router = useRouter();

  const titleId = useId();
  const descriptionId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [error, setError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const meetingCount =
    athleteClass.meetings.length;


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
  // DELETE CLASS
  // =======================================================

  async function handleDelete(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      disabled ||
      submittingRef.current
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setError(null);

    try {
      const result =
        await deleteAthleteClass(
          teamId,
          academicTermId,
          athleteClass.id
        );

      if (!result.success) {
        setError(result.error);

        return;
      }

      dialogRef.current?.close();

      setError(null);

      router.refresh();
    } catch {
      setError(
        "Unable to confirm that the class was deleted. " +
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
      {/* DELETE BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        disabled={disabled || isSubmitting}
        title="Delete class"
        aria-label={`Delete ${athleteClass.courseName}`}
        className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted transition hover:border-danger/30 hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 className="size-4" />
      </button>


      {/* DELETE CONFIRMATION DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          event.preventDefault();

          closeDialog();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <form
          onSubmit={handleDelete}
          className="flex max-h-[90dvh] min-h-0 flex-col"
        >
          {/* DIALOG HEADER */}

          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                <Trash2 className="size-5" />
              </div>

              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-lg font-semibold text-foreground"
                >
                  Delete class
                </h2>

                <p
                  id={descriptionId}
                  className="mt-1 text-sm text-muted"
                >
                  Permanently remove this course
                  from the athlete&apos;s schedule.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeDialog}
              disabled={isSubmitting}
              aria-label="Close delete class dialog"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="size-5" />
            </button>
          </div>


          {/* DIALOG BODY */}

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">

            {/* COURSE DETAILS */}

            <div className="space-y-3 rounded-xl border border-border bg-background p-4">
              <div className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 size-5 shrink-0 text-primary" />

                <div className="min-w-0">
                  <p className="wrap-break-word text-sm font-semibold text-foreground">
                    {athleteClass.courseName}
                  </p>

                  {athleteClass.courseCode && (
                    <p className="mt-1 text-xs text-muted">
                      {athleteClass.courseCode}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-3">
                <div>
                  <p className="text-xs text-muted">
                    Athlete
                  </p>

                  <p className="mt-1 wrap-break-word text-sm font-medium text-foreground">
                    {athleteName}
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <CalendarRange className="mt-0.5 size-4 shrink-0 text-muted" />

                  <div className="min-w-0">
                    <p className="text-xs text-muted">
                      Academic term
                    </p>

                    <p className="mt-1 wrap-break-word text-sm font-medium text-foreground">
                      {academicTermName}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted">
                    Associated recurring meetings
                  </p>

                  <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {meetingCount}
                  </p>
                </div>
              </div>
            </div>


            {/* PERMANENT DELETION WARNING */}

            <div className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger/5 p-4">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger" />

              <div>
                <p className="text-sm font-semibold text-danger">
                  This action cannot be undone.
                </p>

                <p className="mt-1 text-xs leading-relaxed text-muted">
                  The course and all associated
                  recurring class meetings will be
                  permanently deleted.
                </p>

                <p className="mt-2 text-xs leading-relaxed text-muted">
                  The athlete&apos;s roster membership
                  and other courses will not be affected.
                </p>
              </div>
            </div>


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
          </div>


          {/* DIALOG FOOTER */}

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border bg-surface px-5 py-4">
            <button
              type="button"
              autoFocus
              onClick={closeDialog}
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-foreground transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={disabled || isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-danger px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />

                  Deleting class...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" />

                  Delete class
                </>
              )}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}