import {
  Users,
  UserCheck,
  Shield,
  Archive,
} from "lucide-react";

import type {
  RosterSummary,
} from "@repo/supabase/types/athletes";

import {
  DashboardStatCard,
} from "../dashboard/dashboard-stat-card";

type RosterOverviewProps = {
  summary: RosterSummary;
};

export function RosterOverview({
  summary,
}: RosterOverviewProps) {
  return (
    <section aria-label="Roster overview">

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <DashboardStatCard
          label="Current roster"
          value={summary.current}
          description="Active, inactive, and redshirt"
          icon={Users}
        />

        <DashboardStatCard
          label="Active athletes"
          value={summary.active}
          description="Active roster memberships"
          icon={UserCheck}
        />

        <DashboardStatCard
          label="Redshirt athletes"
          value={summary.redshirt}
          description="Designated redshirt athletes"
          icon={Shield}
        />

        <DashboardStatCard
          label="Former athletes"
          value={summary.former}
          description="Graduated, transferred, or removed"
          icon={Archive}
        />

      </div>

    </section>
  );
}