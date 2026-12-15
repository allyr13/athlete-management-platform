
import Link from "next/link";

import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Layers,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

import {
  getSynQSchedulingRequirements,
} from "@/lib/scheduling-requirements";

import {
  SchedulingRequirementsManager,
} from "@/components/schedule/scheduling-requirements-manager";


// =========================================================
// PAGE METADATA
// =========================================================

export const metadata = {
  title: "Scheduling Requirements | SynQ",
};


// =========================================================
// SUMMARY CARD
// =========================================================

function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof CalendarDays;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">
          {label}
        </p>

        <div className="shrink-0 rounded-lg bg-primary/10 p-2">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>

      <p className="mt-3 text-3xl font-semibold text-foreground">
        {value}
      </p>

      <p className="mt-1 text-xs text-muted">
        {description}
      </p>
    </div>
  );
}


// =========================================================
// PAGE
// =========================================================

export default async function SchedulingRequirementsPage() {
  const {
    team,
    requirements,
    activeRequirements,
    inactiveRequirements,
    schedulableRequirements,
    unschedulableRequirements,
    groups,
    weeklyDemand,
    permissions,
  } = await getSynQSchedulingRequirements();

  const warningCount =
    unschedulableRequirements.length;

  return (
    <div className="min-w-0 w-full px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1600px] space-y-6">

        {/* PAGE HEADER */}

        <div className="space-y-4">
          <Link
            href="/schedule"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />

            Back to schedule
          </Link>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Scheduling Requirements
            </h1>

            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              Define the recurring sessions, participating
              practice groups, and scheduling constraints
              for {team.name}.
            </p>
          </div>
        </div>


        {/* SUMMARY CARDS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Active requirements"
            value={activeRequirements.length}
            description={`${inactiveRequirements.length} inactive`}
            icon={Layers}
          />

          <SummaryCard
            label="Weekly sessions"
            value={weeklyDemand.totalWeeklySessions}
            description="Requested recurring sessions"
            icon={CalendarDays}
          />

          <SummaryCard
            label="Weekly hours"
            value={Number(
              weeklyDemand.totalWeeklyHours.toFixed(2)
            )}
            description="Total requested session hours"
            icon={Clock}
          />

          <SummaryCard
            label="Ready to schedule"
            value={`${schedulableRequirements.length}/${activeRequirements.length}`}
            description="Eligible active requirements"
            icon={CheckCircle2}
          />
        </div>


        {/* READ-ONLY NOTICE */}

        {!permissions.canManage && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Read-only access
              </p>

              <p className="mt-1 text-sm text-muted">
                You can view scheduling requirements,
                but you do not have permission to modify them.
              </p>
            </div>
          </div>
        )}


        {/* REQUIREMENT WARNINGS */}

        {warningCount > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                {warningCount}{" "}
                {warningCount === 1
                  ? "requirement needs"
                  : "requirements need"}{" "}
                attention
              </p>

              <p className="mt-1 text-sm text-muted">
                Review the affected practice groups
                and scheduling constraints before
                generating a weekly schedule.
              </p>
            </div>
          </div>
        )}


        {/* REQUIREMENTS MANAGER */}

        <SchedulingRequirementsManager
          key={team.id}
          teamId={team.id}
          teamName={team.name}
          requirements={requirements}
          groups={groups}
          canManage={permissions.canManage}
        />


        {/* SCHEDULING INFORMATION */}

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">
                How scheduling requirements work
              </h2>

              <p className="text-sm leading-relaxed text-muted">
                Scheduling requirements define what your
                team needs to accomplish each week.
                They do not create calendar events directly.
                Automatic schedule generation will use
                these requirements alongside athlete class
                schedules, availability, practice groups,
                and existing calendar events.
              </p>

              <p className="text-sm leading-relaxed text-muted">
                You can modify or deactivate requirements
                without affecting previously scheduled events.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
