import Link from "next/link";

import {
  UserPlus,
  GraduationCap,
  CalendarPlus,
  Layers,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";

type QuickAction = {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  enabled: boolean;
};

const quickActions: QuickAction[] = [
  {
    label: "Add athlete",
    description: "Add an athlete to your roster",
    href: "/roster",
    icon: UserPlus,
    enabled: false,
  },
  {
    label: "Add class schedule",
    description: "Manage academic commitments",
    href: "/class-schedules",
    icon: GraduationCap,
    enabled: false,
  },
  {
    label: "Create practice",
    description: "Schedule a team activity",
    href: "/schedule",
    icon: CalendarPlus,
    enabled: false,
  },
  {
    label: "Manage groups",
    description: "Organize practice assignments",
    href: "/practice-groups",
    icon: Layers,
    enabled: false,
  },
];

export function DashboardQuickActions() {
  return (
    <section className="rounded-2xl border border-border bg-surface shadow-sm">

      <div className="border-b border-border p-5">
        <h2 className="text-lg font-semibold">
          Quick actions
        </h2>

        <p className="mt-1 text-sm text-muted">
          Common coaching tasks
        </p>
      </div>

      <div className="space-y-2 p-4">
        {quickActions.map((action) => {
          const Icon = action.icon;

          const content = (
            <>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {action.label}
                </p>

                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {action.description}
                </p>
              </div>

              <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
            </>
          );

          if (!action.enabled) {
            return (
              <div
                key={action.label}
                aria-disabled="true"
                title="Coming soon"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-border p-3 opacity-60"
              >
                {content}
              </div>
            );
          }

          return (
            <Link
              key={action.label}
              href={action.href}
              className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/30 hover:bg-primary-soft"
            >
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}