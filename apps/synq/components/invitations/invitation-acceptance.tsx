"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Mail,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Loader2,
  LogIn,
  UserPlus,
  LogOut,
} from "lucide-react";

import {
  createClient,
} from "@repo/supabase/client";

import {
  acceptStaffInvitation,
} from "../../app/invite/actions";

import {
  captureInvitationToken,
  clearPendingInvitation,
  getPendingInvitation,
} from "../../lib/invitation-session";

type InvitationAcceptanceProps = {
  isAuthenticated: boolean;
  email: string | null;
};

export function InvitationAcceptance({
  isAuthenticated,
  email,
}: InvitationAcceptanceProps) {
  const router = useRouter();

  const [token, setToken] =
    useState<string | null>(null);

  const [isReady, setIsReady] =
    useState(false);

  const [storageAvailable, setStorageAvailable] =
    useState(true);

  const [isLoading, setIsLoading] =
    useState(false);

  const [isSigningOut, setIsSigningOut] =
    useState(false);

  const [isAccepted, setIsAccepted] =
    useState(false);

  const [workspaceSelected, setWorkspaceSelected] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    const capturedToken =
      captureInvitationToken();

    setToken(capturedToken);

    setStorageAvailable(
      !capturedToken ||
      getPendingInvitation() === capturedToken
    );

    setIsReady(true);
  }, []);

  async function handleAccept() {
    if (!token || isLoading) {
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const result =
        await acceptStaffInvitation(token);

      if (!result.success) {
        setError(result.error);
        return;
      }

      clearPendingInvitation();
      setToken(null);

      setWorkspaceSelected(
        result.workspaceSelected
      );

      setIsAccepted(true);
    } catch {
      setError(
        "Unable to accept the invitation. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSwitchAccount() {
    setError(null);
    setIsSigningOut(true);

    try {
      const supabase = createClient();

      const { error: signOutError } =
        await supabase.auth.signOut({
          scope: "local",
        });

      if (signOutError) {
        setError(
          "Unable to sign out. Please try again."
        );

        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setError(
        "Unable to switch accounts."
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  function handleCancel() {
    clearPendingInvitation();

    router.replace(
      isAuthenticated
        ? "/dashboard"
        : "/login"
    );
  }

  if (!isReady) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />

        <p className="text-sm text-muted">
          Loading invitation...
        </p>
      </div>
    );
  }

  if (isAccepted) {
    return (
      <div className="space-y-5">

        <div className="flex flex-col items-center py-4 text-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">

            <CheckCircle2 className="h-9 w-9 text-success" />

          </div>

          <h2 className="mt-4 text-xl font-semibold">
            Invitation accepted
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-muted">
            You have successfully joined your
            athletic program.
          </p>

        </div>

        {!workspaceSelected && (
          <div className="rounded-xl border border-warning/20 bg-warning/5 p-4 text-sm text-muted">
            Your membership was created successfully.
            Select your organization and team to continue.
          </div>
        )}

        <Link
          href={
            workspaceSelected
              ? "/dashboard"
              : "/organizations"
          }
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          {workspaceSelected
            ? "Continue to dashboard"
            : "Select organization"}

          <ArrowRight className="h-4 w-4" />
        </Link>

      </div>
    );
  }

  if (!token) {
    return (
      <div className="space-y-5">

        <div className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger/5 p-4">

          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />

          <div>
            <p className="font-medium text-danger">
              Invitation unavailable
            </p>

            <p className="mt-2 text-sm text-muted">
              Open the original invitation link
              provided by your team administrator.
            </p>
          </div>

        </div>

        <Link
          href={
            isAuthenticated
              ? "/dashboard"
              : "/login"
          }
          className="flex w-full items-center justify-center rounded-lg border border-border px-4 py-3 text-sm font-medium hover:bg-background"
        >
          {isAuthenticated
            ? "Return to dashboard"
            : "Return to sign in"}
        </Link>

      </div>
    );
  }

  return (
    <div className="space-y-5">

      <div className="flex items-start gap-3 rounded-xl bg-primary-soft p-4">

        <Mail className="mt-0.5 h-6 w-6 shrink-0 text-primary" />

        <div>
          <p className="font-semibold">
            Staff invitation
          </p>

          <p className="mt-2 text-sm leading-relaxed text-muted">
            Accept your invitation to collaborate
            with an athletic program on SynQ.
          </p>
        </div>

      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/5 p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

          {error}
        </div>
      )}

      {!storageAvailable && (
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-4 text-sm text-muted">
          Browser session storage is unavailable.
          You may need to reopen your original
          invitation link after signing in.
        </div>
      )}

      {isAuthenticated ? (
        <>
          <div className="rounded-xl border border-border p-4">

            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Signed in as
            </p>

            <p className="mt-2 break-all text-sm font-semibold">
              {email ?? "Unknown email"}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-muted">
              This must match the email address
              specified by your team administrator.
            </p>

          </div>

          <button
            type="button"
            disabled={
              isLoading || isSigningOut
            }
            onClick={handleAccept}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Accepting invitation...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Accept invitation
              </>
            )}
          </button>

          <button
            type="button"
            disabled={
              isLoading || isSigningOut
            }
            onClick={handleSwitchAccount}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-3 text-sm font-medium hover:bg-background disabled:opacity-50"
          >
            {isSigningOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}

            Use a different account
          </button>
        </>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-muted">
            Sign in to your existing account or
            create a new account using the email
            address that received this invitation.
          </p>

          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <LogIn className="h-4 w-4" />

            Sign in
          </Link>

          <Link
            href="/register"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-3 text-sm font-medium hover:bg-background"
          >
            <UserPlus className="h-4 w-4" />

            Create an account
          </Link>
        </>
      )}

      <div className="flex items-start gap-3 rounded-xl bg-background p-4">

        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

        <p className="text-xs leading-relaxed text-muted">
          Invitations are single-use, expire after
          seven days, and require a verified email
          address matching the intended recipient.
        </p>

      </div>

      <button
        type="button"
        disabled={isLoading || isSigningOut}
        onClick={handleCancel}
        className="w-full text-center text-sm text-muted hover:text-foreground disabled:opacity-50"
      >
        Cancel invitation acceptance
      </button>

    </div>
  );
}