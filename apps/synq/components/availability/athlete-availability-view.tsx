"use client";

import {
  useId,
  useState,
} from "react";

import type { ReactNode } from "react";

import {
  CalendarDays,
  ListChecks,
} from "lucide-react";

type AvailabilityView = "calendar" | "rules";

type AthleteAvailabilityViewProps = {
  calendar: ReactNode;
  rules: ReactNode;
  initialView?: AvailabilityView;
};

const VIEW_OPTIONS = [
  {
    value: "calendar",
    label: "Weekly calendar",
    icon: CalendarDays,
  },
  {
    value: "rules",
    label: "Availability rules",
    icon: ListChecks,
  },
] as const;

export function AthleteAvailabilityView({
  calendar,
  rules,
  initialView = "calendar",
}: AthleteAvailabilityViewProps) {
  const [activeView, setActiveView] =
    useState<AvailabilityView>(initialView);

  const viewId = useId();

  return (
    <section className="min-w-0 space-y-5">
      <div
        role="group"
        aria-label="Athlete availability view"
        className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-2"
      >
        {VIEW_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isActive =
            activeView === option.value;

          return (
            <button
              key={option.value}
              id={`${viewId}-${option.value}-button`}
              type="button"
              aria-pressed={isActive}
              aria-controls={`${viewId}-${option.value}`}
              onClick={() =>
                setActiveView(option.value)
              }
              className={`
                inline-flex min-h-11 flex-1
                items-center justify-center gap-2
                rounded-lg px-4 py-2
                text-sm font-medium
                transition-colors
                sm:flex-none
                ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted hover:bg-background hover:text-foreground"
                }
              `}
            >
              <Icon
                aria-hidden="true"
                className="h-4 w-4 shrink-0"
              />

              {option.label}
            </button>
          );
        })}
      </div>

      <div
        id={`${viewId}-calendar`}
        role="region"
        aria-labelledby={`${viewId}-calendar-button`}
        hidden={activeView !== "calendar"}
        className="min-w-0"
      >
        {calendar}
      </div>

      <div
        id={`${viewId}-rules`}
        role="region"
        aria-labelledby={`${viewId}-rules-button`}
        hidden={activeView !== "rules"}
        className="min-w-0"
      >
        {rules}
      </div>
    </section>
  );
}