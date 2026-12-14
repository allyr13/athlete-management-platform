import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  CalendarDays,
  LockKeyhole,
  Users,
  Building2,
  ArrowLeftRight,
} from "lucide-react";

import { createClient } from "@repo/supabase/server";
import { getProductContext } from "@repo/supabase/context/product";

import { LogoutButton } from "../../components/auth/logout-button";

export const metadata: Metadata = {
  title: "Product Access | SynQ",
};

export default async function AccessPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const {
    organizations,
    activeOrganization,
    activeTeam,
    productAccess,
    permissions,
  } = await getProductContext(user.id, "synq");

  if (organizations.length === 0) {
    redirect("/onboarding");
  }

  if (!activeOrganization) {
    redirect("/organizations");
  }

  if (!activeTeam) {
    redirect("/teams");
  }

  if (permissions.canAccess) {
    redirect("/dashboard");
  }

  const accessStatus =
    productAccess?.access_status ?? "not activated";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-xl space-y-8 rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-10">

        <div className="flex items-center gap-3">
          <CalendarDays className="h-10 w-10 text-primary" />

          <span className="text-3xl font-bold text-primary">
            SynQ
          </span>
        </div>

        <div className="h-1 w-12 rounded-full bg-secondary" />

        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft">
            <LockKeyhole className="h-8 w-8 text-primary" />
          </div>

          <h1 className="text-3xl font-bold">
            SynQ access required
          </h1>

          <p className="text-sm leading-relaxed text-muted">
            Your selected team does not currently
            have access to the SynQ scheduling
            workspace.
          </p>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-background p-5">

          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-primary" />

            <div>
              <p className="text-xs text-muted">
                Organization
              </p>

              <p className="font-semibold">
                {activeOrganization.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" />

            <div>
              <p className="text-xs text-muted">
                Selected team
              </p>

              <p className="font-semibold">
                {activeTeam.name}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted">
              Recorded subscription status
            </p>

            <p className="font-semibold capitalize text-warning">
              {accessStatus}
            </p>
          </div>

        </div>

        <p className="text-center text-sm text-muted">
          Contact your organization administrator
          or platform administrator to activate
          or restore access.
        </p>

        <Link
          href="/teams"
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Switch team
        </Link>

        <div className="border-t border-border pt-6">
          <LogoutButton />
        </div>

      </div>
    </main>
  );
}