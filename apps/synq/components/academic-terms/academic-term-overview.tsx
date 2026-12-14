import {
  Archive,
  CalendarDays,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";

import type {
  AcademicTermSummary,
} from "@repo/supabase/types/academic-terms";

type AcademicTermOverviewProps = {
  summary: AcademicTermSummary;
};

type OverviewCardProps = {
  label: string;
  value: number;
  icon: LucideIcon;
  iconClassName: string;
};

function OverviewCard({
  label,
  value,
  icon: Icon,
  iconClassName,
}: OverviewCardProps) {
  return (
    <div
      className="
        min-w-0 rounded-xl border border-border
        bg-surface px-4 py-3
      "
    >
      <p className="text-xs font-medium text-muted">
        {label}
      </p>

      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-2xl font-semibold tabular-nums text-foreground">
          {value}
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
    </div>
  );
}

export function AcademicTermOverview({
  summary,
}: AcademicTermOverviewProps) {
  return (
    <div
      className="
        grid grid-cols-2 gap-3
        sm:grid-cols-3 xl:grid-cols-5
      "
    >
      <OverviewCard
        label="Total terms"
        value={summary.total}
        icon={CalendarDays}
        iconClassName="bg-primary-soft text-primary"
      />

      <OverviewCard
        label="Current"
        value={summary.current}
        icon={CalendarCheck}
        iconClassName="bg-success/10 text-success"
      />

      <OverviewCard
        label="Upcoming"
        value={summary.upcoming}
        icon={CalendarClock}
        iconClassName="bg-info/10 text-info"
      />

      <OverviewCard
        label="Completed"
        value={summary.completed}
        icon={CheckCircle2}
        iconClassName="bg-primary-soft text-primary"
      />

      <OverviewCard
        label="Archived"
        value={summary.archived}
        icon={Archive}
        iconClassName="bg-muted/10 text-muted"
      />
    </div>
  );
}