"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  Loader2,
  Power,
  PowerOff,
  X,
} from "lucide-react";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import {
  setAthleteAvailabilityActive,
} from "../../app/(workspace)/availability/actions";


// =========================================================
// COMPONENT PROPS
// =========================================================

type ToggleAvailabilityDialogProps = {
  availability: AthleteAvailability;
  teamId: string;
  athleteName: string;
  disabled?: boolean;
};


// =========================================================
// MAIN COMPONENT
// =========================================================

export function ToggleAvailabilityDialog({
  availability,
  teamId,
  athleteName,
  disabled = false,
}: ToggleAvailabilityDialogProps) {

  const router = useRouter();

  const dialogId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [requiresRefresh, setRequiresRefresh] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);


  // =======================================================
  // TARGET STATUS
  // =======================================================

  const nextActiveStatus =
    !availability.isActive;

  const actionLabel =
    nextActiveStatus
      ? "Reactivate"
      : "Deactivate";

  const ActionIcon =
    nextActiveStatus
      ? Power
      : PowerOff;

  const actionColor =
    nextActiveStatus
      ? "text-success"
      : "text-warning";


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

    setError(null);

    setRequiresRefresh(false);

    dialogRef.current?.showModal();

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

    setError(null);

    setRequiresRefresh(false);

  }


  // =======================================================
  // CONFIRM STATUS CHANGE
  // =======================================================

  async function handleConfirm(): Promise<void> {

    if (
      disabled ||
      submittingRef.current ||
      requiresRefresh
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);

    setError(null);

    try {

      const result =
        await setAthleteAvailabilityActive(
          teamId,
          availability.id,
          nextActiveStatus
        );

      if (!result.success) {

        setError(result.error);

        return;

      }

      dialogRef.current?.close();

      router.refresh();

    } catch {

      setRequiresRefresh(true);

      setError(
        "Unable to confirm the status change. Close this dialog to refresh the page before trying again."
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

      {/* STATUS CHANGE TRIGGER */}

      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        aria-label={`${actionLabel} ${availability.title}`}
        title={`${actionLabel} availability`}
        className={`
          inline-flex min-h-9 items-center
          justify-center gap-2 rounded-lg
          border border-border bg-surface
          px-3 py-2 text-sm font-medium
          transition-colors hover:bg-background
          disabled:cursor-not-allowed
          disabled:opacity-50
          ${actionColor}
        `}
      >

        <ActionIcon className="h-4 w-4" />

        {actionLabel}

      </button>


      {/* CONFIRMATION DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
        aria-busy={isSubmitting}
        onCancel={(event) => {
          event.preventDefault();
          handleClose();
        }}
        className="
          fixed inset-0 m-auto
          max-h-[90dvh]
          w-[calc(100%-2rem)]
          max-w-md overflow-y-auto
          rounded-2xl border border-border
          bg-surface p-0 text-foreground
          shadow-2xl backdrop:bg-black/50
        "
      >

        {/* HEADER */}

        <header className="
          flex items-start justify-between gap-3
          border-b border-border px-5 py-4
        ">

          <div className="flex items-start gap-3">

            <div className={`
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
              ${
                nextActiveStatus
                  ? "bg-success/10 text-success"
                  : "bg-warning/10 text-warning"
              }
            `}>

              <ActionIcon className="h-5 w-5" />

            </div>

            <div>

              <h2
                id={`${dialogId}-title`}
                className="text-lg font-semibold"
              >

                {actionLabel} availability

              </h2>

              <p className="mt-1 text-sm text-muted">

                Change the enabled status of this rule.

              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close status dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg text-muted
              hover:bg-background
              disabled:opacity-40
            "
          >

            <X className="h-5 w-5" />

          </button>

        </header>


        {/* CONTENT */}

        <div className="space-y-4 p-5">

          <p
            id={`${dialogId}-description`}
            className="text-sm text-foreground"
          >

            Are you sure you want to{" "}

            {actionLabel.toLowerCase()}{" "}

            <span className="font-semibold">
              {availability.title}
            </span>{" "}

            for {athleteName}?

          </p>

          <div className="
            space-y-3 rounded-xl
            border border-border bg-background p-4
          ">

            <div className="flex justify-between gap-3">

              <span className="text-sm text-muted">

                Current status

              </span>

              <span className={`
                text-sm font-semibold
                ${
                  availability.isActive
                    ? "text-success"
                    : "text-muted"
                }
              `}>

                {availability.isActive
                  ? "Enabled"
                  : "Disabled"}

              </span>

            </div>

            <div className="flex justify-between gap-3">

              <span className="text-sm text-muted">

                New status

              </span>

              <span className={`
                text-sm font-semibold
                ${
                  nextActiveStatus
                    ? "text-success"
                    : "text-muted"
                }
              `}>

                {nextActiveStatus
                  ? "Enabled"
                  : "Disabled"}

              </span>

            </div>

          </div>

          <div className={`
            flex items-start gap-2
            rounded-lg border p-3
            ${
              nextActiveStatus
                ? "border-success/20 bg-success/5"
                : "border-warning/20 bg-warning/5"
            }
          `}>

            <AlertCircle className={`
              mt-0.5 h-4 w-4 shrink-0
              ${actionColor}
            `} />

            <p className="text-xs text-muted">

              {nextActiveStatus

                ? "This rule will be considered by scheduling features whenever its effective dates and recurrence apply. Existing dates and times will not change."

                : "This rule will be excluded from scheduling calculations. Its configuration will be preserved and can be reactivated later."}

            </p>

          </div>

          {error && (

            <div
              role="alert"
              className="
                rounded-lg border border-danger/30
                bg-danger/5 p-3 text-sm text-danger
              "
            >

              {error}

            </div>

          )}

        </div>


        {/* FOOTER */}

        <footer className="
          flex flex-col-reverse gap-2
          border-t border-border px-5 py-4
          sm:flex-row sm:justify-end
        ">

          <button
            type="button"
            autoFocus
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
            type="button"
            disabled={
              disabled ||
              isSubmitting ||
              requiresRefresh
            }
            onClick={handleConfirm}
            className={`
              inline-flex min-h-10 items-center
              justify-center gap-2 rounded-lg
              px-4 py-2.5 text-sm font-semibold
              transition-colors
              disabled:cursor-not-allowed
              disabled:opacity-50
              ${
                nextActiveStatus
                  ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                  : "bg-warning/10 text-warning hover:bg-warning/20"
              }
            `}
          >

            {isSubmitting ? (

              <>

                <Loader2 className="h-4 w-4 animate-spin" />

                Updating...

              </>

            ) : (

              <>

                <ActionIcon className="h-4 w-4" />

                {actionLabel}

              </>

            )}

          </button>

        </footer>

      </dialog>

    </>

  );

}