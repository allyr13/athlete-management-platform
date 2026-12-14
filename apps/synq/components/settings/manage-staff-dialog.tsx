"use client";

import {
  useRef,
  useState,
} from "react";

import {
  X,
  Settings2,
  Loader2,
  UserMinus,
  AlertCircle,
  Save,
} from "lucide-react";

import {
  updateStaffRole,
  removeStaffMember,
} from "../../app/(workspace)/settings/actions";

import {
  getInvitableRoles,
  isTeamRole,
  TEAM_ROLES,
  type TeamRole,
} from "../../lib/staff-roles";

type ManageStaffDialogProps = {
  teamId: string;
  membershipId: string;
  name: string;
  email: string | null;
  currentRole: string;
  isOrganizationAdmin: boolean;
};

export function ManageStaffDialog({
  teamId,
  membershipId,
  name,
  email,
  currentRole,
  isOrganizationAdmin,
}: ManageStaffDialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const initialRole: TeamRole =
    isTeamRole(currentRole)
      ? currentRole
      : "viewer";

  const [selectedRole, setSelectedRole] =
    useState<TeamRole>(initialRole);

  const [isLoading, setIsLoading] =
    useState(false);

  const [confirmRemoval, setConfirmRemoval] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const availableRoles =
    getInvitableRoles(isOrganizationAdmin);

  const currentRoleLabel =
    TEAM_ROLES.find(
      (role) => role.value === currentRole
    )?.label ?? currentRole;

  function openDialog() {
    setSelectedRole(initialRole);
    setConfirmRemoval(false);
    setError(null);

    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (!isLoading) {
      dialogRef.current?.close();
    }
  }

  async function handleSave() {
    if (
      isLoading ||
      selectedRole === currentRole
    ) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await updateStaffRole(
        teamId,
        membershipId,
        selectedRole
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
    } catch {
      setError(
        "Unable to update the staff role."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRemove() {
    if (
      isLoading ||
      !confirmRemoval
    ) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await removeStaffMember(
        teamId,
        membershipId
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
    } catch {
      setError(
        "Unable to remove this staff member."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-background"
      >
        <Settings2 className="h-3.5 w-3.5" />
        Manage
      </button>

      <dialog
        ref={dialogRef}
        aria-label={`Manage ${name}`}
        onCancel={(event) => {
          if (isLoading) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-left text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">

          <div>
            <h2 className="text-lg font-semibold">
              Manage staff member
            </h2>

            <p className="mt-2 font-medium">
              {name}
            </p>

            <p className="mt-1 break-all text-xs text-muted">
              {email}
            </p>
          </div>

          <button
            type="button"
            onClick={closeDialog}
            disabled={isLoading}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-muted hover:bg-background disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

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

          {confirmRemoval ? (
            <>
              <div className="rounded-xl border border-danger/20 bg-danger/5 p-4">

                <h3 className="font-semibold text-danger">
                  Remove team access?
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {name} will lose access to this
                  team through their assigned
                  membership. Their account and
                  historical records will be preserved.
                </p>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Pending invitations issued by this
                  staff member will also be revoked.
                </p>

              </div>

              <div className="flex flex-wrap justify-end gap-3">

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setConfirmRemoval(false);
                    setError(null);
                  }}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleRemove}
                  className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserMinus className="h-4 w-4" />
                  )}

                  Confirm removal
                </button>

              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-background p-4">

                <p className="text-xs text-muted">
                  Current role
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {currentRoleLabel}
                </p>

              </div>

              <fieldset disabled={isLoading}>

                <legend className="mb-3 text-sm font-medium">
                  Change team role
                </legend>

                <div className="space-y-2">

                  {availableRoles.map((role) => (
                    <label
                      key={role.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                        selectedRole === role.value
                          ? "border-primary bg-primary-soft"
                          : "border-border hover:bg-background"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`role-${membershipId}`}
                        checked={
                          selectedRole === role.value
                        }
                        onChange={() =>
                          setSelectedRole(role.value)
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

              <div className="flex justify-end gap-3">

                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={isLoading}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={
                    isLoading ||
                    selectedRole === currentRole
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}

                  Save changes
                </button>

              </div>

              <div className="space-y-3 border-t border-border pt-5">

                <h3 className="text-sm font-semibold text-danger">
                  Remove team access
                </h3>

                <p className="text-xs leading-relaxed text-muted">
                  Deactivate this staff membership
                  without deleting the user's account
                  or historical records.
                </p>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setError(null);
                    setConfirmRemoval(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-danger/30 px-4 py-2.5 text-sm font-medium text-danger hover:bg-danger/5 disabled:opacity-50"
                >
                  <UserMinus className="h-4 w-4" />

                  Remove staff member
                </button>

              </div>
            </>
          )}

        </div>
      </dialog>
    </>
  );
}