import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  Building2,
  Users,
  CalendarCheck,
  ArrowRight,
} from "lucide-react";

import { createClient } from "@repo/supabase/server";
import { getUserOrganizations } from "@repo/supabase/queries/organizations";
import { LogoutButton } from "../../components/auth/logout-button";

export const metadata: Metadata = {
  title: "Get Started | SynQ",
};

export default async function OnboardingPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const organizations = await getUserOrganizations(
    user.id
  );

  if (organizations.length > 0) {
    redirect("/dashboard");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user.id)
    .single();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-2xl space-y-8 rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-12">

        <div className="flex items-center gap-3">
          <CalendarDays className="h-10 w-10 text-primary" />

          <span className="text-3xl font-bold text-primary">
            SynQ
          </span>
        </div>

        <div className="h-1 w-12 rounded-full bg-secondary" />

        <div className="space-y-3">
          <p className="text-sm font-semibold text-primary">
            GET STARTED
          </p>

          <h1 className="text-3xl font-bold">
            Welcome, {profile?.first_name || "Coach"}!
          </h1>

          <p className="leading-relaxed text-muted">
            Let's set up your athletic workspace.
            Start by connecting with your organization,
            then create your team and begin managing
            your athletes and schedules.
          </p>
        </div>

        <div className="space-y-4">

          <Link
            href="/onboarding/organization"
            className="group flex items-center gap-4 rounded-xl border border-primary bg-primary-soft p-5 transition hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Building2 className="h-6 w-6" />
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold text-primary">
                STEP 1
              </p>

              <h2 className="font-semibold">
                Set up your organization
              </h2>

              <p className="text-sm text-muted">
                Connect your school, club, or athletic program.
              </p>
            </div>

            <ArrowRight className="h-5 w-5 shrink-0 text-primary transition group-hover:translate-x-1" />
          </Link>

          <div className="flex items-center gap-4 rounded-xl border border-border p-5 opacity-60">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-background">
              <Users className="h-6 w-6 text-muted" />
            </div>

            <div>
              <p className="text-xs font-semibold text-muted">
                STEP 2
              </p>

              <h2 className="font-semibold">
                Set up your team
              </h2>

              <p className="text-sm text-muted">
                Select your sport and configure your team.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-border p-5 opacity-60">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-background">
              <CalendarCheck className="h-6 w-6 text-muted" />
            </div>

            <div>
              <p className="text-xs font-semibold text-muted">
                STEP 3
              </p>

              <h2 className="font-semibold">
                Launch your workspace
              </h2>

              <p className="text-sm text-muted">
                Start managing your athletes and schedules.
              </p>
            </div>
          </div>

        </div>

        <div className="border-t border-border pt-6">
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}