"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  RefreshCw,
  X,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Info,
} from "lucide-react";

import { useRouter } from "next/navigation";

import {
  ROSTER_STATUSES,
  formatRosterStatus,
  type RosterStatus,
} from "@repo/supabase/types/athletes";

import {
  updateRosterStatus,
} from "../../app/(workspace)/roster/actions";

import {
  RosterStatusBadge,
} from "./roster-status-badge";

type ChangeRosterStatusDialogProps = {
  teamId: string;
  teamAthleteId: string;
  athleteName: string;
  currentStatus: RosterStatus;
};

const FORMER_STATUSES: RosterStatus[] = [
  "graduated",
  "transferred",
  "removed",
];

function isFormerStatus(
  status: RosterStatus
): boolean {
  return FORMER_STATUSES.includes(status);
}

export function ChangeRosterStatusDialog({
  teamId,
  teamAthleteId,
  athleteName,
  currentStatus,
}: ChangeRosterStatusDialogProps) {
  const router = useRouter();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [selectedStatus, setSelectedStatus] =
    useState<RosterStatus>(currentStatus);

  const [error, setError] =
    useState<string | null>(null);

  const hasChanges =
    selectedStatus !== currentStatus;

  const isLeavingRoster =
    !isFormerStatus(currentStatus) &&
    isFormerStatus(selectedStatus);

  const isReturningToRoster =
    isFormerStatus(currentStatus) &&
    !isFormerStatus(selectedStatus);

  // =======================================================
  // DIALOG MANAGEMENT
  // =======================================================

  function openDialog() {
    setSelectedStatus(currentStatus);
    setError(null);

    dialogRef.current?.showModal();

    setIsOpen(true);
  }

  function closeDialog() {
    if (submittingRef.current) {
      return;
    }

    dialogRef.current?.close();

    setIsOpen(false);
    setSelectedStatus(currentStatus);
    setError(null);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  // =======================================================
  // FORM SUBMISSION
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      !hasChanges
    ) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setError(null);

    try {
      const result =
        await updateRosterStatus(
          teamId,
          teamAthleteId,
          selectedStatus
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();

      setIsOpen(false);

      router.refresh();

    } catch {
      setError(
        "Unable to confirm the status update. Refresh the page before retrying."
      );

    } finally {
      submittingRef.current = false;

      setIsSubmitting(false);
    }
  }

  // =======================================================
  // COMPONENT
  // =======================================================

  return (
    <>
      {/* TRIGGER */}

      <button
        type="button"
        onClick={openDialog}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary-soft"
      >
        <RefreshCw className="h-4 w-4" />

        Change status
      </button>

      {/* DIALOG */}

      <dialog
        ref={dialogRef}
        aria-label="Change roster status"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => setIsOpen(false)}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >

        {/* HEADER */}

        <div className="flex items-start gap-3 border-b border-border p-5 sm:p-6">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <RefreshCw className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">
              Change roster status
            </h2>

            <p className="mt-1 text-sm text-muted">
              Update the team membership for{" "}
              {athleteName}.
            </p>
          </div>

          <button
            type="button"
            onClick={closeDialog}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-muted hover:bg-background disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>

          <div className="space-y-5 p-5 sm:p-6">

            {/* ERROR */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                {error}
              </div>
            )}

            {/* CURRENT STATUS */}

            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-3">

              <span className="text-sm font-medium">
                Current status
              </span>

              <RosterStatusBadge
                status={currentStatus}
              />

            </div>

            {/* STATUS OPTIONS */}

            <fieldset
              disabled={isSubmitting}
              className="space-y-2"
            >
              <legend className="mb-3 text-sm font-semibold">
                New roster status
              </legend>

              {ROSTER_STATUSES.map((status) => {
                const isSelected =
                  selectedStatus === status.value;

                return (
                  <label
                    key={status.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary-soft"
                        : "border-border hover:bg-background"
                    } ${
                      isSubmitting
                        ? "cursor-not-allowed opacity-60"
                        : ""
                    }`}
                  >

                    <input
                      type="radio"
                      name="rosterStatus"
                      value={status.value}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedStatus(
                          status.value
                        );

                        setError(null);
                      }}
                      className="mt-1 h-4 w-4 accent-primary"
                    />

                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">

                        <span className="text-sm font-medium">
                          {status.label}
                        </span>

                        {status.value ===
                          currentStatus && (
                          <span className="rounded-md bg-background px-2 py-0.5 text-xs text-muted">
                            Current
                          </span>
                        )}

                      </div>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {status.description}
                      </p>

                    </div>

                  </label>
                );
              })}

            </fieldset>

            {/* LEAVING ROSTER WARNING */}

            {isLeavingRoster && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/10 p-3"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

                <div>
                  <p className="text-sm font-semibold text-warning">
                    Leaving the current roster
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Changing this athlete to{" "}
                    {formatRosterStatus(selectedStatus)}
                    {" "}will remove them from the
                    current roster and record
                    their departure date.
                    Historical records will
                    be retained.
                  </p>
                </div>

              </div>
            )}

            {/* REACTIVATION NOTICE */}

            {isReturningToRoster && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-success/20 bg-success/10 p-3"
              >
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-success" />

                <div>
                  <p className="text-sm font-semibold text-success">
                    Returning to the current roster
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    This athlete will return to
                    the current roster using
                    their existing athlete record.
                    Their departure date will
                    be cleared.
                  </p>
                </div>

              </div>
            )}

            {/* GENERAL INFORMATION */}

            <div className="flex items-start gap-2 rounded-lg bg-background p-3">

              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

              <p className="text-xs leading-relaxed text-muted">
                Roster status changes only affect
                this team's membership. They do
                not delete the athlete or change
                their membership on other teams.
              </p>

            </div>

          </div>

          {/* FOOTER */}

          <div className="flex flex-wrap justify-end gap-3 border-t border-border p-5 sm:p-6">

            <button
              type="button"
              onClick={closeDialog}
              disabled={isSubmitting}
              className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isSubmitting || !hasChanges
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}

              {isSubmitting
                ? "Updating status..."
                : "Update status"}
            </button>

          </div>

        </form>

      </dialog>
    </>
  );
}