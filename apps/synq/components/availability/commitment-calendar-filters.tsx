"use client";

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  GraduationCap,
  SlidersHorizontal,
} from "lucide-react";

import {
  COMMITMENT_CATEGORY_LABELS,
  DEFAULT_COMMITMENT_FILTERS,
} from "../../lib/athlete-commitment-calendar";

import type {
  CommitmentCategory,
  CommitmentCalendarFilters,
  AthleteCommitmentEvent,
} from "../../lib/athlete-commitment-calendar";

const FILTER_OPTIONS = [
  {
    category: "academic",
    icon: GraduationCap,
    className: "border-blue-500/30 bg-blue-500/10 text-blue-600",
    description: "Hard constraint",
  },
  {
    category: "unavailable",
    icon: Ban,
    className: "border-rose-500/30 bg-rose-500/10 text-rose-600",
    description: "Hard constraint",
  },
  {
    category: "preferred",
    icon: CheckCircle2,
    className: "border-teal-500/30 bg-teal-500/10 text-teal-600",
    description: "Soft preference",
  },
  {
    category: "avoid",
    icon: AlertTriangle,
    className: "border-orange-500/30 bg-orange-500/10 text-orange-600",
    description: "Soft preference",
  },
] as const;

type CommitmentCalendarFiltersProps = {
  filters: CommitmentCalendarFilters;
  events: AthleteCommitmentEvent[];
  onChange: (filters: CommitmentCalendarFilters) => void;
};

export function CommitmentCalendarFilters({
  filters,
  events,
  onChange,
}: CommitmentCalendarFiltersProps) {
  const counts: Record<CommitmentCategory, number> = {
    academic: 0,
    unavailable: 0,
    preferred: 0,
    avoid: 0,
  };

  for (const event of events) {
    counts[event.category] += 1;
  }

  const visibleCount = events.filter(
    (event) => filters[event.category]
  ).length;

  const allSelected = FILTER_OPTIONS.every(
    (option) => filters[option.category]
  );

  const noneSelected = FILTER_OPTIONS.every(
    (option) => !filters[option.category]
  );

  function toggleCategory(
    category: CommitmentCategory
  ): void {
    onChange({
      ...filters,
      [category]: !filters[category],
    });
  }

  function showAll(): void {
    onChange({
      ...DEFAULT_COMMITMENT_FILTERS,
    });
  }

  function hideAll(): void {
    onChange({
      academic: false,
      unavailable: false,
      preferred: false,
      avoid: false,
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2">
          <SlidersHorizontal className="mt-0.5 h-4 w-4 text-primary" />

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Calendar filters
            </h3>

            <p className="mt-1 text-xs text-muted">
              Choose which commitments appear on the calendar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={showAll}
            disabled={allSelected}
            className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-primary hover:bg-background disabled:opacity-40"
          >
            Show all
          </button>

          <button
            type="button"
            onClick={hideAll}
            disabled={noneSelected}
            className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted hover:bg-background disabled:opacity-40"
          >
            Hide all
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {FILTER_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = filters[option.category];

          return (
            <button
              key={option.category}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                toggleCategory(option.category)
              }
              className={`
                flex min-w-0 items-center gap-3
                rounded-xl border p-3 text-left
                transition-colors
                ${
                  selected
                    ? option.className
                    : "border-border bg-background text-muted"
                }
              `}
            >
              <Icon
                aria-hidden="true"
                className="h-5 w-5 shrink-0"
              />

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">
                  {
                    COMMITMENT_CATEGORY_LABELS[
                      option.category
                    ]
                  }
                </p>

                <p className="mt-1 text-[11px] opacity-80">
                  {option.description}
                </p>
              </div>

              <span className="text-sm font-semibold tabular-nums">
                {counts[option.category]}
              </span>
            </button>
          );
        })}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p
          aria-live="polite"
          className="text-xs font-medium text-foreground"
        >
          {visibleCount} of {events.length} commitments visible
        </p>

        <p className="text-xs text-muted">
          Filters do not affect scheduling constraints.
        </p>
      </footer>
    </section>
  );
}