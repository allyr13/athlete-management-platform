import {
  formatRosterStatus,
  type RosterStatus,
} from "@repo/supabase/types/athletes";

type RosterStatusBadgeProps = {
  status: RosterStatus;
};

const statusStyles: Record<RosterStatus, string> = {
  active: "bg-success/10 text-success",
  inactive: "bg-warning/10 text-warning",
  redshirt: "bg-info/10 text-info",
  graduated: "bg-background text-muted",
  transferred: "bg-background text-muted",
  removed: "bg-danger/10 text-danger",
};

export function RosterStatusBadge({
  status,
}: RosterStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {formatRosterStatus(status)}
    </span>
  );
}