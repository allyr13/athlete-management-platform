import {
  Users,
  CalendarDays,
  TriangleAlert,
  Layers,
} from "lucide-react";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  DashboardWelcome,
} from "../../../components/dashboard/dashboard-welcome";

import {
  DashboardStatCard,
} from "../../../components/dashboard/dashboard-stat-card";

import {
  UpcomingPractices,
} from "../../../components/dashboard/upcoming-practices";

import {
  DashboardQuickActions,
} from "../../../components/dashboard/dashboard-quick-actions";

export default async function DashboardPage() {
  const {
    user,
    supabase,
    activeOrganization,
    activeTeam,
  } = await requireSynQWorkspace();

  const [profileResult, rosterResult] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("first_name")
        .eq("id", user.id)
        .maybeSingle(),

      supabase
        .from("team_athletes")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("team_id", activeTeam.id)
        .eq("roster_status", "active"),
    ]);

  if (profileResult.error) {
    console.error(
      "Unable to retrieve dashboard profile:",
      profileResult.error.message
    );
  }

  if (rosterResult.error) {
    console.error(
      "Unable to retrieve roster count:",
      rosterResult.error.message
    );
  }

  const firstName =
    profileResult.data?.first_name || "Coach";

  const rosterCount = rosterResult.error
    ? null
    : rosterResult.count;

  return (
    <main className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8">

      {/* Welcome banner */}
      <DashboardWelcome
        firstName={firstName}
        teamName={activeTeam.name}
        organizationName={activeOrganization.name}
        timezone={activeOrganization.timezone}
      />

      {/* Team overview */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">
            Team overview
          </h2>

          <p className="mt-1 text-sm text-muted">
            A snapshot of your team and scheduling activity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <DashboardStatCard
            label="Roster athletes"
            value={rosterCount ?? "—"}
            description={
              rosterCount === null
                ? "Unable to retrieve roster count"
                : "Athletes on your active roster"
            }
            icon={Users}
            unavailable={rosterCount === null}
          />

          <DashboardStatCard
            label="Practices this week"
            value="—"
            description="Scheduling coming soon"
            icon={CalendarDays}
            unavailable
          />

          <DashboardStatCard
            label="Schedule conflicts"
            value="—"
            description="Conflict detection coming soon"
            icon={TriangleAlert}
            variant="warning"
            unavailable
          />

          <DashboardStatCard
            label="Practice groups"
            value="—"
            description="Group management coming soon"
            icon={Layers}
            unavailable
          />

        </div>
      </section>

      {/* Main dashboard content */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">

        <div className="xl:col-span-2">
          <UpcomingPractices />
        </div>

        <div className="xl:col-span-1">
          <DashboardQuickActions />
        </div>

      </div>

      {/* Footer */}
      <footer className="border-t border-border py-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            SynQ · Athletic Scheduling
          </span>

          <span>
            {activeTeam.name} ·{" "}
            {activeOrganization.name}
          </span>
        </div>
      </footer>

    </main>
  );
}