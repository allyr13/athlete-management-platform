import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Users,
  type LucideIcon,
} from "lucide-react";

import type {
  PracticeGroupSummary,
} from "@repo/supabase/types/practice-groups";


// =========================================================
// COMPONENT PROPS
// =========================================================

type PracticeGroupOverviewProps = {
  summary: PracticeGroupSummary;
};


// =========================================================
// STATISTIC CARD
// =========================================================

type StatisticCardProps = {
  label: string;

  value: number | string;

  description: string;

  icon: LucideIcon;

  iconClassName?: string;
};

function StatisticCard({
  label,
  value,
  description,
  icon: Icon,
  iconClassName = "bg-primary/10 text-primary",
}: StatisticCardProps) {

  return (
    <div
      className="
        min-w-0 rounded-xl border
        border-border bg-surface p-5
        shadow-sm
      "
    >
      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">

          <p className="text-sm font-medium text-muted">
            {label}
          </p>

          <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">
            {value}
          </p>
        </div>

        <div
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl ${iconClassName}
          `}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}


// =========================================================
// PRACTICE GROUP OVERVIEW
// =========================================================

export function PracticeGroupOverview({
  summary,
}: PracticeGroupOverviewProps) {

  const coverageWidth = Math.min(
    100,
    Math.max(
      0,
      summary.coveragePercentage
    )
  );

  const coveragePercentage =
    Math.round(summary.coveragePercentage);


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      aria-label="Practice group overview"
      className="space-y-5"
    >

      {/* PRIMARY STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatisticCard
          label="Total groups"
          value={summary.totalGroups}
          description={
            `${summary.activeGroups} active · ` +
            `${summary.inactiveGroups} inactive`
          }
          icon={Layers}
        />

        <StatisticCard
          label="Schedulable groups"
          value={summary.schedulableGroups}
          description="Active groups with eligible members"
          icon={CheckCircle2}
          iconClassName="bg-success/10 text-success"
        />

        <StatisticCard
          label="Athletes assigned"
          value={summary.athletesInActiveGroups}
          description={
            `Of ${summary.totalCurrentAthletes} ` +
            "current roster athletes"
          }
          icon={Users}
        />

        <StatisticCard
          label="Roster coverage"
          value={`${coveragePercentage}%`}
          description={
            `${summary.athletesWithoutActiveGroups} ` +
            "athletes without an active group"
          }
          icon={Users}
          iconClassName={
            summary.athletesWithoutActiveGroups > 0
              ? "bg-warning/10 text-warning"
              : "bg-success/10 text-success"
          }
        />
      </div>


      {/* COVERAGE AND MEMBERSHIP BREAKDOWN */}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">

        {/* ROSTER COVERAGE */}

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">

          <div className="flex items-start justify-between gap-3">

            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Active group coverage
              </h2>

              <p className="mt-1 text-xs text-muted">
                Unique athletes included in at
                least one active practice group.
              </p>
            </div>

            <span className="text-xl font-semibold tabular-nums text-foreground">
              {coveragePercentage}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Active practice group coverage"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={coverageWidth}
            className="
              mt-5 h-3 overflow-hidden
              rounded-full bg-border
            "
          >
            <div
              className="
                h-full rounded-full
                bg-primary transition-all
              "
              style={{
                width: `${coverageWidth}%`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <span className="h-2.5 w-2.5 rounded-full bg-primary" />

              <span className="text-xs text-muted">
                {summary.athletesInActiveGroups} assigned
              </span>
            </div>

            <div className="flex items-center gap-2">

              <span className="h-2.5 w-2.5 rounded-full bg-border" />

              <span className="text-xs text-muted">
                {summary.athletesWithoutActiveGroups} unassigned
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">

            <div>
              <p className="text-xs text-muted">
                Active memberships
              </p>

              <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                {summary.totalActiveMemberships}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted">
                Average active group size
              </p>

              <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                {summary.averageActiveGroupSize.toFixed(1)}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted">
            Athletes can belong to multiple groups.
            Coverage counts each athlete only once.
          </p>
        </div>


        {/* MEMBERSHIP TYPE BREAKDOWN */}

        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">

          <h2 className="text-sm font-semibold text-foreground">
            Membership configuration
          </h2>

          <p className="mt-1 text-xs text-muted">
            Distribution of all configured practice groups.
          </p>

          <div className="mt-5 space-y-4">

            {[
              {
                label: "Full roster",
                count: summary.allRosterGroups,
                color: "#2563EB",
              },
              {
                label: "Position based",
                count: summary.positionBasedGroups,
                color: "#0D9488",
              },
              {
                label: "Manual selection",
                count: summary.manualGroups,
                color: "#7C3AED",
              },
            ].map((item) => {

              const percentage =
                summary.totalGroups > 0
                  ? (item.count /
                      summary.totalGroups) * 100
                  : 0;

              return (
                <div
                  key={item.label}
                  className="space-y-2"
                >

                  <div className="flex items-center justify-between gap-3">

                    <span className="text-sm text-foreground">
                      {item.label}
                    </span>

                    <span className="text-sm font-medium tabular-nums text-muted">
                      {item.count}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={item.label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percentage}
                    className="
                      h-2 overflow-hidden
                      rounded-full bg-border
                    "
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>


      {/* EMPTY ACTIVE GROUP WARNING */}

      {summary.activeEmptyGroups > 0 && (
        <div
          className="
            flex items-start gap-3 rounded-xl
            border border-warning/20
            bg-warning/5 p-4
          "
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>

            <p className="text-sm font-medium text-foreground">
              {summary.activeEmptyGroups} active{" "}
              {summary.activeEmptyGroups === 1
                ? "group has"
                : "groups have"}{" "}
              no current members
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              These groups cannot be used for
              scheduling until eligible athletes
              are included. Review their membership
              configuration or deactivate them.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}