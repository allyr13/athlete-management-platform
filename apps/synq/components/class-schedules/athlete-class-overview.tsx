import {
  CalendarDays,
  Clock,
  GraduationCap,
  Monitor,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import {
  formatClassDuration,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassScheduleSummary,
} from "@repo/supabase/types/class-schedules";


// =========================================================
// PROPS
// =========================================================

type AthleteClassOverviewProps = {
  summary: ClassScheduleSummary;
};


// =========================================================
// STATISTIC CARD PROPS
// =========================================================

type StatisticCardProps = {
  label: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
};


// =========================================================
// STATISTIC CARD
// =========================================================

function StatisticCard({
  label,
  value,
  description,
  icon: Icon,
}: StatisticCardProps) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted sm:text-sm">
          {label}
        </p>

        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-4" />
        </div>
      </div>

      <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
      </p>

      <p className="mt-1 text-xs leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}


// =========================================================
// COMPONENT
// =========================================================

export function AthleteClassOverview({
  summary,
}: AthleteClassOverviewProps) {
  return (
    <section
      aria-label="Academic schedule overview"
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <StatisticCard
          label="Total courses"
          value={summary.totalCourses}
          description="Courses in the selected term"
          icon={GraduationCap}
        />

        <StatisticCard
          label="Recurring meetings"
          value={summary.totalMeetings}
          description="Configured meeting patterns"
          icon={CalendarDays}
        />

        <StatisticCard
          label="Asynchronous courses"
          value={summary.asynchronousCourses}
          description="Courses without fixed meeting times"
          icon={Monitor}
        />

        <StatisticCard
          label="Recurring class time"
          value={formatClassDuration(
            summary.totalRecurringMinutes
          )}
          description="Combined recurring meeting duration"
          icon={Clock}
        />

      </div>

      {summary.totalMeetings > 0 && (
        <p className="text-xs leading-relaxed text-muted">
          Recurring class time assumes all configured
          meeting patterns occur within the same week.
          Actual weekly class time may vary based on
          effective dates.
        </p>
      )}
    </section>
  );
}