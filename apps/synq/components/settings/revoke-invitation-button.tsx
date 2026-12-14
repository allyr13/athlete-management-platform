"use client";

import {
  useRef,
  useState,
} from "react";

import {
  X,
  AlertCircle,
  Loader2,
  MailX,
} from "lucide-react";

import {
  revokeStaffInvitation,
} from "../../app/(workspace)/settings/actions";

type RevokeInvitationButtonProps = {
  teamId: string;
  invitationId: string;
  email: string;
};

export function RevokeInvitationButton({
  teamId,
  invitationId,
  email,
}: RevokeInvitationButtonProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function handleRevoke() {
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result =
        await revokeStaffInvitation(
          teamId,
          invitationId
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
    } catch {
      setError(
        "Unable to revoke this invitation."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setError(null);
          dialogRef.current?.showModal();
        }}
        className="rounded-lg border border-danger/20 px-3 py-2 text-xs font-medium text-danger hover:bg-danger/5"
      >
        Revoke
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Revoke staff invitation"
        onCancel={(event) => {
          if (isLoading) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-left text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10 text-danger">
              <MailX className="h-5 w-5" />
            </div>

            <h2 className="text-lg font-semibold">
              Revoke invitation
            </h2>

          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              dialogRef.current?.close()
            }
            aria-label="Close dialog"
            className="rounded-lg p-2 text-muted hover:bg-background disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        <div className="space-y-4 p-5">

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-danger/5 p-3 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

              {error}
            </div>
          )}

          <p className="text-sm leading-relaxed text-muted">
            Are you sure you want to revoke the
            invitation sent to:
          </p>

          <p className="break-all rounded-lg bg-background p-3 text-sm font-semibold">
            {email}
          </p>

          <p className="text-sm leading-relaxed text-muted">
            The original invitation link will no
            longer be valid. You can create a new
            invitation later if necessary.
          </p>

        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border p-5">

          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              dialogRef.current?.close()
            }
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={handleRevoke}
            className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}

            Revoke invitation
          </button>

        </div>
      </dialog>
    </>
  );
}