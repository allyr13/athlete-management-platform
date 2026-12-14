import {
  formatAcademicTermType,
  formatAcademicTermStatus,
  type AcademicTerm,
  type AcademicTermType,
  type AcademicTermStatus,
} from "@repo/supabase/types/academic-terms";

// =========================================================
// FILTER TYPES
// =========================================================

export type AcademicTermStatusFilter =
  | "all"
  | "unarchived"
  | AcademicTermStatus;

export type AcademicTermTypeFilter =
  | "all"
  | AcademicTermType;

export type AcademicTermSort =
  | "start-newest"
  | "start-oldest"
  | "end-newest"
  | "end-oldest"
  | "name-asc"
  | "name-desc";

// =========================================================
// FILTER STATE
// =========================================================

export type AcademicTermFilters = {
  search: string;
  status: AcademicTermStatusFilter;
  termType: AcademicTermTypeFilter;
  sort: AcademicTermSort;
};

export const DEFAULT_ACADEMIC_TERM_FILTERS:
  AcademicTermFilters = {
    search: "",
    status: "unarchived",
    termType: "all",
    sort: "start-newest",
  };

// =========================================================
// SORT OPTIONS
// =========================================================

export const ACADEMIC_TERM_SORT_OPTIONS = [
  {
    value: "start-newest",
    label: "Start date: newest first",
  },
  {
    value: "start-oldest",
    label: "Start date: oldest first",
  },
  {
    value: "end-newest",
    label: "End date: newest first",
  },
  {
    value: "end-oldest",
    label: "End date: oldest first",
  },
  {
    value: "name-asc",
    label: "Name: A–Z",
  },
  {
    value: "name-desc",
    label: "Name: Z–A",
  },
] as const;

// =========================================================
// NORMALIZE SEARCH TEXT
// =========================================================

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// =========================================================
// SEARCH
// =========================================================

function matchesSearch(
  term: AcademicTerm,
  search: string
): boolean {
  const normalizedSearch =
    normalizeSearch(search);

  if (!normalizedSearch) {
    return true;
  }

  const searchTerms =
    normalizedSearch.split(/\s+/);

  const searchableText = normalizeSearch(
    [
      term.name,
      term.description ?? "",
      term.termType,
      formatAcademicTermType(term.termType),
      term.status,
      formatAcademicTermStatus(term.status),
      term.startDate,
      term.endDate,
    ].join(" ")
  );

  return searchTerms.every(
    (value) => searchableText.includes(value)
  );
}

// =========================================================
// STATUS FILTER
// =========================================================

function matchesStatus(
  term: AcademicTerm,
  status: AcademicTermStatusFilter
): boolean {
  if (status === "all") {
    return true;
  }

  if (status === "unarchived") {
    return !term.isArchived;
  }

  return term.status === status;
}

// =========================================================
// TERM TYPE FILTER
// =========================================================

function matchesTermType(
  term: AcademicTerm,
  termType: AcademicTermTypeFilter
): boolean {
  if (termType === "all") {
    return true;
  }

  return term.termType === termType;
}

// =========================================================
// SORTING
// =========================================================

function compareAcademicTerms(
  a: AcademicTerm,
  b: AcademicTerm,
  sort: AcademicTermSort
): number {
  let result = 0;

  switch (sort) {
    case "start-newest":
      result = b.startDate.localeCompare(
        a.startDate
      );
      break;

    case "start-oldest":
      result = a.startDate.localeCompare(
        b.startDate
      );
      break;

    case "end-newest":
      result = b.endDate.localeCompare(
        a.endDate
      );
      break;

    case "end-oldest":
      result = a.endDate.localeCompare(
        b.endDate
      );
      break;

    case "name-asc":
      result = a.name.localeCompare(
        b.name,
        undefined,
        {
          sensitivity: "base",
          numeric: true,
        }
      );
      break;

    case "name-desc":
      result = b.name.localeCompare(
        a.name,
        undefined,
        {
          sensitivity: "base",
          numeric: true,
        }
      );
      break;
  }

  if (result !== 0) {
    return result;
  }

  // Deterministic fallback sorting.

  const nameComparison =
    a.name.localeCompare(
      b.name,
      undefined,
      {
        sensitivity: "base",
        numeric: true,
      }
    );

  if (nameComparison !== 0) {
    return nameComparison;
  }

  return a.id.localeCompare(b.id);
}

// =========================================================
// APPLY FILTERS
// =========================================================

export function filterAcademicTerms(
  terms: AcademicTerm[],
  filters: AcademicTermFilters
): AcademicTerm[] {
  return terms
    .filter(
      (term) =>
        matchesSearch(term, filters.search) &&
        matchesStatus(term, filters.status) &&
        matchesTermType(term, filters.termType)
    )
    .sort(
      (a, b) =>
        compareAcademicTerms(
          a,
          b,
          filters.sort
        )
    );
}

// =========================================================
// DETECT NON-DEFAULT FILTERS
// =========================================================

export function hasAcademicTermFilters(
  filters: AcademicTermFilters
): boolean {
  return (
    filters.search.trim() !== "" ||

    filters.status !==
      DEFAULT_ACADEMIC_TERM_FILTERS.status ||

    filters.termType !==
      DEFAULT_ACADEMIC_TERM_FILTERS.termType ||

    filters.sort !==
      DEFAULT_ACADEMIC_TERM_FILTERS.sort
  );
}