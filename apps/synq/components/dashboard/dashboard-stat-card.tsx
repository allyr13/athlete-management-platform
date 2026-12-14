import type { LucideIcon } from "lucide-react";

type DashboardStatCardProps = {
  label: string;
  value: number | string;
  description: string;
  icon: LucideIcon;
  variant?: "default" | "success" | "warning";
  unavailable?: boolean;
};

export function DashboardStatCard({
  label,
  value,
  description,
  icon: Icon,
  variant = "default",
  unavailable = false,
}: DashboardStatCardProps) {
  const iconStyles = {
    default: "bg-primary-soft text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
  };

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">

      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted">
          {label}
        </p>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyles[variant]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p
        className={`mt-3 text-3xl font-bold tracking-tight tabular-nums ${
          unavailable
            ? "text-muted"
            : "text-foreground"
        }`}
      >
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        {description}
      </p>

    </section>
  );
}