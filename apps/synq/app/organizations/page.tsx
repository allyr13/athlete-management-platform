import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { createClient } from "@repo/supabase/server";
import { getOrganizationContext } from "@repo/supabase/context/organization";
import { OrganizationSelector } from "../../components/organizations/organization-selector";
import { LogoutButton } from "../../components/auth/logout-button";

export const metadata: Metadata = {
  title: "Select Organization | SynQ",
};

export default async function OrganizationsPage() {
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
  } = await getOrganizationContext(user.id);

  if (organizations.length === 0) {
    redirect("/onboarding");
  }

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

        <div className="space-y-2">
          <h1 className="text-3xl font-bold">
            Select your organization
          </h1>

          <p className="text-sm leading-relaxed text-muted">
            Choose the organization you would like
            to work with.
          </p>
        </div>

        <OrganizationSelector
          organizations={organizations}
          activeOrganizationId={
            activeOrganization?.id ?? null
          }
        />

        <div className="border-t border-border pt-6">
          <LogoutButton />
        </div>

      </div>
    </main>
  );
}