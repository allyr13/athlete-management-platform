"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Loader2,
  MailCheck,
} from "lucide-react";

import {
  getPendingInvitation,
} from "../../lib/invitation-session";

export function InvitationResume() {
  const router = useRouter();

  const [isReady, setIsReady] =
    useState(false);

  useEffect(() => {
    if (getPendingInvitation()) {
      router.replace("/invite");
      return;
    }

    setIsReady(true);
  }, [router]);

  if (!isReady) {
    return (
      <div className="flex flex-col items-center gap-3 py-8">

        <Loader2 className="h-8 w-8 animate-spin text-primary" />

        <p className="text-sm text-muted">
          Retrieving your invitation...
        </p>

      </div>
    );
  }

  return (
    <div className="space-y-5">

      <div className="flex flex-col items-center text-center">

        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">

          <MailCheck className="h-8 w-8 text-success" />

        </div>

        <h2 className="mt-4 text-lg font-semibold">
          Email verified
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted">
          Your account is ready. Reopen the original
          invitation link provided by your team
          administrator to finish joining your team.
        </p>

      </div>

      <div className="rounded-xl bg-background p-4 text-sm leading-relaxed text-muted">
        If your invitation is still open in another
        browser tab, return to that tab and refresh
        the page.
      </div>

      <Link
        href="/dashboard"
        className="flex w-full items-center justify-center rounded-lg border border-border px-4 py-3 text-sm font-medium hover:bg-background"
      >
        Continue without invitation
      </Link>

    </div>
  );
}