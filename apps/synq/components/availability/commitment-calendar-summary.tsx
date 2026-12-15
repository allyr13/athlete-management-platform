import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  ShieldAlert,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
  AthleteCommitmentSummary,
} from "../../lib/athlete-commitment-calendar";

type CommitmentCalendarSummaryProps = {
  summary: AthleteCommitmentSummary;
};

type SummaryCardProps = {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

function formatDuration(minutes: number): string {
  const roundedMinutes = Math.max(
    0,
    Math.round(minutes)
  );

  const hours = Math.floor(
    roundedMinutes / 60
  );

  const remainingMinutes =
    roundedMinutes % 60;

  if (hours === 0) {
    return `${remainingMinutes}m`;
  }

  if (remainingMinutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${remainingMinutes}m`;
}

function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
  iconClassName,
}: SummaryCardProps) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">
          {label}
        </p>

        <div
          className={`
            flex h-9 w-9 shrink-0 items-center
            justify-center rounded-lg
            ${iconClassName}
          `}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}

export function CommitmentCalendarSummary({
  summary,
}: CommitmentCalendarSummaryProps) {
  const totalWeekMinutes = 7 * 24 * 60;

  const blockedPercentage = Math.min(
    100,
    Math.max(
      0,
      (summary.totalBlockedMinutes /
        totalWeekMinutes) *
        100
    )
  );

  const unblockedMinutes = Math.max(
    0,
    totalWeekMinutes -
      summary.totalBlockedMinutes
  );

  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Weekly commitment summary
        </h3>

        <p className="mt-1 text-xs text-muted">
          Includes all recorded commitments for the selected week,
          regardless of calendar filters.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard
          label="Total blocked time"
          value={formatDuration(
            summary.totalBlockedMinutes
          )}
          description={`${summary.hardConstraintEvents} hard constraint events`}
          icon={ShieldAlert}
          iconClassName="bg-danger/10 text-danger"
        />

        <SummaryCard
          label="Academic time"
          value={formatDuration(
            summary.academicMinutes
          )}
          description={`${summary.academicEvents} class meetings`}
          icon={GraduationCap}
          iconClassName="bg-info/10 text-info"
        />

        <SummaryCard
          label="Unavailable time"
          value={formatDuration(
            summary.unavailableMinutes
          )}
          description={`${summary.unavailableEvents} unavailable events`}
          icon={Ban}
          iconClassName="bg-danger/10 text-danger"
        />

        <SummaryCard
          label="Duplicate blocked time"
          value={formatDuration(
            summary.overlappingBlockedMinutes
          )}
          description="Duplicate duration removed from total blocked time"
          icon={Layers}
          iconClassName="bg-warning/10 text-warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* SCHEDULING PREFERENCES */}

        <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
          <h4 className="text-sm font-semibold text-foreground">
            Scheduling preferences
          </h4>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
              <CheckCircle2 className="h-5 w-5" />
            </div>

            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                Preferred time
              </p>

              <p className="text-xs text-muted">
                {summary.preferredEvents} events
              </p>
            </div>

            <p className="text-sm font-semibold tabular-nums">
              {formatDuration(
                summary.preferredMinutes
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                Avoid time
              </p>

              <p className="text-xs text-muted">
                {summary.avoidEvents} events
              </p>
            </div>

            <p className="text-sm font-semibold tabular-nums">
              {formatDuration(
                summary.avoidMinutes
              )}
            </p>
          </div>

          <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted">
            Preference durations may overlap each other or hard
            constraints. Preferences never override hard constraints.
          </p>
        </div>

        {/* WEEKLY DISTRIBUTION */}

        <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
          <h4 className="text-sm font-semibold text-foreground">
            Weekly distribution
          </h4>

          <div className="flex items-center gap-3">
            <CalendarDays className="h-5 w-5 shrink-0 text-primary" />

            <p className="flex-1 text-sm text-muted">
              Days with commitments
            </p>

            <p className="text-sm font-semibold text-foreground">
              {summary.daysWithCommitments}/7
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-danger" />

            <p className="flex-1 text-sm text-muted">
              Days with hard constraints
            </p>

            <p className="text-sm font-semibold text-foreground">
              {summary.daysWithHardConstraints}/7
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 shrink-0 text-primary" />

            <p className="flex-1 text-sm text-muted">
              All-day commitments
            </p>

            <p className="text-sm font-semibold text-foreground">
              {summary.allDayEvents}
            </p>
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted">
                Recorded blocked time
              </p>

              <p className="text-xs font-semibold tabular-nums">
                {blockedPercentage.toFixed(1)}%
              </p>
            </div>

            <div
              role="progressbar"
              aria-label="Percentage of full week blocked"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={blockedPercentage}
              className="h-2 overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-danger transition-all"
                style={{
                  width: `${blockedPercentage}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
              <span>
                {formatDuration(
                  summary.totalBlockedMinutes
                )} blocked
              </span>

              <span>
                {formatDuration(unblockedMinutes)} unblocked
              </span>
            </div>

            <p className="text-xs leading-relaxed text-muted">
              Based on all 168 hours of the week. Unblocked time
              does not establish confirmed athlete availability.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}