import {
  Archive,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
} from "lucide-react";

import {
  formatAcademicTermStatus,
  type AcademicTermStatus,
} from "@repo/supabase/types/academic-terms";

type AcademicTermStatusBadgeProps = {
  status: AcademicTermStatus;
};

const statusConfig = {
  upcoming: {
    icon: CalendarClock,
    className: "bg-info/10 text-info",
  },

  current: {
    icon: CalendarCheck,
    className: "bg-success/10 text-success",
  },

  completed: {
    icon: CheckCircle2,
    className: "bg-primary-soft text-primary",
  },

  archived: {
    icon: Archive,
    className: "bg-muted/10 text-muted",
  },
};

export function AcademicTermStatusBadge({
  status,
}: AcademicTermStatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full px-2.5 py-1
        text-xs font-medium
        ${config.className}
      `}
    >
      <Icon className="h-3.5 w-3.5" />

      {formatAcademicTermStatus(status)}
    </span>
  );
}