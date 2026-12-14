"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  UserPlus,
  X,
  Loader2,
  Link2,
  Copy,
  Check,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import {
  createStaffInvitation,
} from "../../app/(workspace)/settings/actions";

import {
  getInvitableRoles,
  type TeamRole,
} from "../../lib/staff-roles";

type InviteStaffDialogProps = {
  teamId: string;
  teamName: string;
  timezone: string;
  isOrganizationAdmin: boolean;
};

type GeneratedInvitation = {
  url: string;
  expiresAt: string;
  email: string;
};

export function InviteStaffDialog({
  teamId,
  teamName,
  timezone,
  isOrganizationAdmin,
}: InviteStaffDialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const triggerRef =
    useRef<HTMLButtonElement>(null);

  const linkInputRef =
    useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] =
    useState(false);

  const [email, setEmail] =
    useState("");

  const [teamRole, setTeamRole] =
    useState<TeamRole>("assistant_coach");

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [invitation, setInvitation] =
    useState<GeneratedInvitation | null>(
      null
    );

  const [copied, setCopied] =
    useState(false);

  const [copyError, setCopyError] =
    useState(false);

  const availableRoles =
    getInvitableRoles(isOrganizationAdmin);

  function resetForm() {
    setEmail("");
    setTeamRole("assistant_coach");
    setError(null);
    setInvitation(null);
    setCopied(false);
    setCopyError(false);
  }

  function openDialog() {
    resetForm();

    if (!dialogRef.current?.open) {
      dialogRef.current?.showModal();
      setIsOpen(true);
    }
  }

  function closeDialog() {
    if (isLoading) {
      return;
    }

    dialogRef.current?.close();
    setIsOpen(false);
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

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const result =
        await createStaffInvitation(
          teamId,
          email,
          teamRole
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      // Keep the token in the URL fragment so
      // it is not included in HTTP requests.

      const invitationUrl = new URL(
        "/invite",
        window.location.origin
      );

      invitationUrl.hash =
        `token=${encodeURIComponent(
          result.token
        )}`;

      setInvitation({
        url: invitationUrl.toString(),
        expiresAt: result.expiresAt,
        email: email.trim().toLowerCase(),
      });
    } catch {
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function copyInvitation() {
    if (!invitation) {
      return;
    }

    setCopyError(false);

    try {
      await navigator.clipboard.writeText(
        invitation.url
      );

      setCopied(true);
    } catch {
      linkInputRef.current?.focus();
      linkInputRef.current?.select();
      setCopyError(true);
    }
  }

  const formattedExpiration = invitation
    ? new Intl.DateTimeFormat("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: timezone,
      }).format(
        new Date(invitation.expiresAt)
      )
    : "";

  return (
    <>
      {/* Invitation trigger */}

      <button
        ref={triggerRef}
        type="button"
        onClick={openDialog}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        <UserPlus className="h-4 w-4" />
        Invite staff
      </button>

      {/* Invitation dialog */}

      <dialog
        ref={dialogRef}
        aria-labelledby="invite-staff-title"
        onCancel={(event) => {
          if (isLoading) {
            event.preventDefault();
          }
        }}
        onClose={() => {
          setIsOpen(false);
          resetForm();
          triggerRef.current?.focus();
        }}
        onClick={(event) => {
          if (
            event.target === event.currentTarget
          ) {
            closeDialog();
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div>
          {/* Dialog header */}

          <div className="flex items-start justify-between gap-4 border-b border-border p-5">

            <div className="flex items-center gap-3">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                {invitation ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <UserPlus className="h-6 w-6" />
                )}
              </div>

              <div>
                <h2
                  id="invite-staff-title"
                  className="text-lg font-semibold"
                >
                  {invitation
                    ? "Invitation created"
                    : "Invite staff member"}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {teamName}
                </p>
              </div>

            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={closeDialog}
              aria-label="Close invitation dialog"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-background disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>

          </div>

          {invitation ? (
            <>
              {/* Successful invitation */}

              <div className="space-y-5 p-5">

                <div className="rounded-xl border border-success/20 bg-success/5 p-4">
                  <div className="flex items-start gap-3">

                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />

                    <div>
                      <p className="text-sm font-semibold text-success">
                        Invitation generated successfully
                      </p>

                      <p className="mt-2 break-all text-sm text-muted">
                        Share this link with{" "}
                        {invitation.email}.
                      </p>
                    </div>

                  </div>
                </div>

                <div>
                  <label
                    htmlFor="invitation-link"
                    className="mb-2 block text-sm font-medium"
                  >
                    Invitation link
                  </label>

                  <div className="flex gap-2">

                    <input
                      ref={linkInputRef}
                      id="invitation-link"
                      type="text"
                      readOnly
                      value={invitation.url}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
                    />

                    <button
                      type="button"
                      onClick={copyInvitation}
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copy
                        </>
                      )}
                    </button>

                  </div>

                  {copyError && (
                    <p
                      role="alert"
                      className="mt-2 text-xs text-danger"
                    >
                      Automatic copying is unavailable.
                      Copy the selected link manually.
                    </p>
                  )}

                  <p
                    aria-live="polite"
                    className="mt-2 text-xs text-muted"
                  >
                    {copied
                      ? "Invitation link copied."
                      : "Copy and send this link to the recipient."}
                  </p>
                </div>

                <div className="rounded-xl bg-background p-4 text-sm">

                  <p className="font-medium">
                    Expires
                  </p>

                  <p className="mt-1 text-muted">
                    {formattedExpiration}
                  </p>

                </div>

                <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">

                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

                  <p className="text-sm leading-relaxed text-muted">
                    Copy this link before closing.
                    For security, the original invitation
                    link cannot be retrieved later.
                    No email has been sent automatically.
                  </p>

                </div>

              </div>

              <div className="flex justify-end border-t border-border p-5">

                <button
                  type="button"
                  onClick={closeDialog}
                  className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  Done
                </button>

              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit}>

              {/* Invitation form */}

              <div className="space-y-5 p-5">

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/5 p-3 text-sm text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="staff-email"
                    className="mb-2 block text-sm font-medium"
                  >
                    Email address
                  </label>

                  <input
                    id="staff-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    disabled={isLoading}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="coach@example.com"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />

                  <p className="mt-2 text-xs text-muted">
                    The recipient must use this email
                    address to accept the invitation.
                  </p>
                </div>

                <fieldset disabled={isLoading}>

                  <legend className="mb-3 text-sm font-medium">
                    Team role
                  </legend>

                  <div className="space-y-2">
                    {availableRoles.map((role) => (
                      <label
                        key={role.value}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                          teamRole === role.value
                            ? "border-primary bg-primary-soft"
                            : "border-border hover:bg-background"
                        }`}
                      >
                        <input
                          type="radio"
                          name="team-role"
                          value={role.value}
                          checked={
                            teamRole === role.value
                          }
                          onChange={() =>
                            setTeamRole(role.value)
                          }
                          className="mt-1 accent-primary"
                        />

                        <div>
                          <p className="text-sm font-medium">
                            {role.label}
                          </p>

                          <p className="mt-1 text-xs leading-relaxed text-muted">
                            {role.description}
                          </p>
                        </div>

                      </label>
                    ))}
                  </div>

                </fieldset>

                <div className="flex items-start gap-3 rounded-xl bg-background p-4">

                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

                  <p className="text-xs leading-relaxed text-muted">
                    Invitations expire after seven days,
                    can only be accepted once, and require
                    a verified email address.
                  </p>

                </div>

              </div>

              {/* Form actions */}

              <div className="flex flex-wrap justify-end gap-3 border-t border-border p-5">

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={closeDialog}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isLoading || !email.trim()
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4" />
                      Generate invitation
                    </>
                  )}
                </button>

              </div>

            </form>
          )}
        </div>
      </dialog>
    </>
  );
}