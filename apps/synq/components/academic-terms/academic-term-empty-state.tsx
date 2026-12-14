"use client";

import {
  CalendarDays,
  SearchX,
  RotateCcw,
} from "lucide-react";

type AcademicTermEmptyStateProps = {
  hasTerms: boolean;
  canCreate: boolean;
  onReset?: () => void;
  onShowAll?: () => void;
};

export function AcademicTermEmptyState({
  hasTerms,
  canCreate,
  onReset,
  onShowAll,
}: AcademicTermEmptyStateProps) {
  const Icon = hasTerms
    ? SearchX
    : CalendarDays;

  return (
    <div
      className="
        flex flex-col items-center
        px-6 py-12 text-center
      "
    >
      <div
        className="
          flex h-12 w-12 items-center
          justify-center rounded-xl
          bg-primary-soft text-primary
        "
      >
        <Icon className="h-6 w-6" />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-foreground">
        {hasTerms
          ? "No matching academic terms"
          : "No academic terms yet"}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-muted">
        {hasTerms
          ? "Try adjusting your search or filters to find the academic term you are looking for."
          : canCreate
            ? "Create your first academic term to begin organizing athlete class schedules and availability."
            : "Your organization has not created any academic terms yet."}
      </p>

      {hasTerms && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="
                inline-flex items-center gap-2
                rounded-lg border border-border
                bg-surface px-3 py-2
                text-xs font-medium text-foreground
                transition-colors hover:bg-muted/10
              "
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}

          {onShowAll && (
            <button
              type="button"
              onClick={onShowAll}
              className="
                rounded-lg px-3 py-2
                text-xs font-medium text-primary
                transition-colors hover:bg-primary-soft
              "
            >
              Show all terms
            </button>
          )}
        </div>
      )}
    </div>
  );
}