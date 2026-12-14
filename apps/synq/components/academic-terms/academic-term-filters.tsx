"use client";

import {
  Search,
  RotateCcw,
  X,
} from "lucide-react";

import {
  ACADEMIC_TERM_TYPES,
  ACADEMIC_TERM_STATUSES,
} from "@repo/supabase/types/academic-terms";

import {
  ACADEMIC_TERM_SORT_OPTIONS,
  hasAcademicTermFilters,
  type AcademicTermFilters,
  type AcademicTermStatusFilter,
  type AcademicTermTypeFilter,
  type AcademicTermSort,
} from "../../lib/academic-term-filters";

type AcademicTermFiltersProps = {
  filters: AcademicTermFilters;
  onChange: (
    filters: AcademicTermFilters
  ) => void;
  onReset: () => void;
};

const selectClassName = `
  h-10 w-full rounded-lg
  border border-border bg-surface
  px-3 text-sm text-foreground
  outline-none transition-colors
  focus:border-primary focus:ring-2
  focus:ring-primary/15
`;

export function AcademicTermFilterControls({
  filters,
  onChange,
  onReset,
}: AcademicTermFiltersProps) {
  const hasFilters =
    hasAcademicTermFilters(filters);

  return (
    <div className="space-y-3 border-b border-border px-5 py-4">

      {/* SEARCH AND FILTERS */}

      <div
        className="
          grid grid-cols-1 gap-3
          sm:grid-cols-2
          xl:grid-cols-[minmax(200px,1fr)_160px_140px_200px]
        "
      >
        {/* SEARCH */}

        <div className="relative sm:col-span-2 xl:col-span-1">
          <Search
            className="
              pointer-events-none absolute
              left-3 top-1/2 h-4 w-4
              -translate-y-1/2 text-muted
            "
          />

          <input
            type="search"
            aria-label="Search academic terms"
            placeholder="Search academic terms..."
            value={filters.search}
            onChange={(event) =>
              onChange({
                ...filters,
                search: event.target.value,
              })
            }
            className="
              h-10 w-full rounded-lg
              border border-border bg-surface
              pl-9 pr-9 text-sm text-foreground
              outline-none transition-colors
              placeholder:text-muted
              focus:border-primary
              focus:ring-2 focus:ring-primary/15
              [&::-webkit-search-cancel-button]:hidden
            "
          />

          {filters.search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() =>
                onChange({
                  ...filters,
                  search: "",
                })
              }
              className="
                absolute right-3 top-1/2
                -translate-y-1/2 rounded
                text-muted hover:text-foreground
              "
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* STATUS FILTER */}

        <select
          aria-label="Filter by academic term status"
          value={filters.status}
          onChange={(event) =>
            onChange({
              ...filters,
              status:
                event.target.value as AcademicTermStatusFilter,
            })
          }
          className={selectClassName}
        >
          <option value="unarchived">
            Unarchived
          </option>

          <option value="all">
            All statuses
          </option>

          {ACADEMIC_TERM_STATUSES.map(
            (status) => (
              <option
                key={status.value}
                value={status.value}
              >
                {status.label}
              </option>
            )
          )}
        </select>

        {/* TERM TYPE FILTER */}

        <select
          aria-label="Filter by academic term type"
          value={filters.termType}
          onChange={(event) =>
            onChange({
              ...filters,
              termType:
                event.target.value as AcademicTermTypeFilter,
            })
          }
          className={selectClassName}
        >
          <option value="all">
            All types
          </option>

          {ACADEMIC_TERM_TYPES.map(
            (termType) => (
              <option
                key={termType.value}
                value={termType.value}
              >
                {termType.label}
              </option>
            )
          )}
        </select>

        {/* SORTING */}

        <select
          aria-label="Sort academic terms"
          value={filters.sort}
          onChange={(event) =>
            onChange({
              ...filters,
              sort:
                event.target.value as AcademicTermSort,
            })
          }
          className={selectClassName}
        >
          {ACADEMIC_TERM_SORT_OPTIONS.map(
            (option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            )
          )}
        </select>
      </div>

      {/* RESET FILTERS */}

      {hasFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="
              inline-flex items-center gap-1.5
              text-xs font-medium text-muted
              transition-colors hover:text-primary
            "
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}