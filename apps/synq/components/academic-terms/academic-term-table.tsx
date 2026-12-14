"use client";

import {
  useMemo,
  useState,
} from "react";

import type {
  AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  DEFAULT_ACADEMIC_TERM_FILTERS,
  filterAcademicTerms,
  type AcademicTermFilters,
} from "../../lib/academic-term-filters";

import {
  AcademicTermFilterControls,
} from "./academic-term-filters";

import {
  AcademicTermTableContent,
} from "./academic-term-table-content";

import {
  AcademicTermEmptyState,
} from "./academic-term-empty-state";

type AcademicTermTableProps = {
  terms: AcademicTerm[];
  organizationId: string;
  organizationName: string;
  canCreate: boolean;
  canEdit: boolean;
};

export function AcademicTermTable({
  terms,
  organizationId,
  organizationName,
  canCreate,
  canEdit,
}: AcademicTermTableProps) {
  const [filters, setFilters] =
    useState<AcademicTermFilters>({
      ...DEFAULT_ACADEMIC_TERM_FILTERS,
    });

  const filteredTerms = useMemo(
    () =>
      filterAcademicTerms(
        terms,
        filters
      ),
    [terms, filters]
  );

  const archivedCount = useMemo(
    () =>
      terms.filter(
        (term) => term.isArchived
      ).length,
    [terms]
  );

  function resetFilters() {
    setFilters({
      ...DEFAULT_ACADEMIC_TERM_FILTERS,
    });
  }

  function showAllTerms() {
    setFilters({
      ...DEFAULT_ACADEMIC_TERM_FILTERS,
      status: "all",
    });
  }

  return (
    <section
      className="
        min-w-0 overflow-hidden
        rounded-xl border border-border
        bg-surface
      "
    >
      {/* TABLE HEADER */}

      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">
          Academic calendar
        </h2>

        <p className="mt-1 text-sm text-muted">
          View current, upcoming, and historical terms.
        </p>
      </div>

      {/* FILTER CONTROLS */}

      {terms.length > 0 && (
        <AcademicTermFilterControls
          filters={filters}
          onChange={setFilters}
          onReset={resetFilters}
        />
      )}

      {/* TABLE OR EMPTY STATE */}

      {filteredTerms.length > 0 ? (
        <AcademicTermTableContent
          terms={filteredTerms}
          organizationId={organizationId}
          organizationName={organizationName}
          canEdit={canEdit}
        />
      ) : (
        <AcademicTermEmptyState
          hasTerms={terms.length > 0}
          canCreate={canCreate}
          onReset={resetFilters}
          onShowAll={showAllTerms}
        />
      )}

      {/* TABLE FOOTER */}

      {terms.length > 0 && (
        <div
          className="
            flex flex-col gap-2
            border-t border-border
            px-5 py-3 text-xs text-muted
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <p aria-live="polite">
            Showing {filteredTerms.length} of{" "}
            {terms.length} academic{" "}
            {terms.length === 1
              ? "term"
              : "terms"}
          </p>

          {filters.status === "unarchived" &&
            archivedCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    ...DEFAULT_ACADEMIC_TERM_FILTERS,
                    status: "archived",
                  })
                }
                className="
                  text-left font-medium
                  text-primary hover:underline
                "
              >
                View archived ({archivedCount})
              </button>
            )}
        </div>
      )}
    </section>
  );
}