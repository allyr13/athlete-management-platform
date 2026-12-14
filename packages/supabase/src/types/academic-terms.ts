import type { Database } from "../database.types";

// =========================================================
// GENERATED DATABASE TYPES
// =========================================================

export type AcademicTermRow =
  Database["synq"]["Tables"]["academic_terms"]["Row"];

// =========================================================
// ACADEMIC TERM TYPES
// =========================================================

export const ACADEMIC_TERM_TYPES = [
  {
    value: "fall",
    label: "Fall",
  },
  {
    value: "spring",
    label: "Spring",
  },
  {
    value: "summer",
    label: "Summer",
  },
  {
    value: "winter",
    label: "Winter",
  },
  {
    value: "other",
    label: "Other",
  },
] as const;

export type AcademicTermType =
  (typeof ACADEMIC_TERM_TYPES)[number]["value"];

// =========================================================
// ACADEMIC TERM STATUS
// =========================================================

export const ACADEMIC_TERM_STATUSES = [
  {
    value: "upcoming",
    label: "Upcoming",
  },
  {
    value: "current",
    label: "Current",
  },
  {
    value: "completed",
    label: "Completed",
  },
  {
    value: "archived",
    label: "Archived",
  },
] as const;

export type AcademicTermStatus =
  (typeof ACADEMIC_TERM_STATUSES)[number]["value"];

// =========================================================
// NORMALIZED ACADEMIC TERM
// =========================================================

export type AcademicTerm = {
  id: string;
  organizationId: string;
  name: string;
  termType: AcademicTermType;
  startDate: string;
  endDate: string;
  description: string | null;
  isArchived: boolean;
  status: AcademicTermStatus;
  createdAt: string;
  updatedAt: string;
};

// =========================================================
// SUMMARY
// =========================================================

export type AcademicTermSummary = {
  total: number;
  upcoming: number;
  current: number;
  completed: number;
  archived: number;
};

// =========================================================
// FORM INPUTS
// =========================================================

export type CreateAcademicTermInput = {
  name: string;
  termType: AcademicTermType;
  startDate: string;
  endDate: string;
  description: string;
};

export type UpdateAcademicTermInput =
  CreateAcademicTermInput & {
    termId: string;
  };

// =========================================================
// TYPE VALIDATION
// =========================================================

export function isAcademicTermType(
  value: string
): value is AcademicTermType {
  return ACADEMIC_TERM_TYPES.some(
    (type) => type.value === value
  );
}

// =========================================================
// LABEL FORMATTING
// =========================================================

export function formatAcademicTermType(
  value: string
): string {
  return (
    ACADEMIC_TERM_TYPES.find(
      (type) => type.value === value
    )?.label ?? value
  );
}

export function formatAcademicTermStatus(
  value: string
): string {
  return (
    ACADEMIC_TERM_STATUSES.find(
      (status) => status.value === value
    )?.label ?? value
  );
}

// =========================================================
// ORGANIZATION LOCAL DATE
// =========================================================

export function getOrganizationLocalDate(
  timezone: string,
  now: Date = new Date()
): string {
  const parts = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  ).formatToParts(now);

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  const day = parts.find(
    (part) => part.type === "day"
  )?.value;

  if (!year || !month || !day) {
    throw new Error(
      "Unable to determine organization local date."
    );
  }

  return `${year.padStart(4, "0")}-${month}-${day}`;
}

// =========================================================
// DETERMINE ACADEMIC TERM STATUS
// =========================================================

export function getAcademicTermStatus(
  startDate: string,
  endDate: string,
  isArchived: boolean,
  localDate: string
): AcademicTermStatus {
  if (isArchived) {
    return "archived";
  }

  if (localDate < startDate) {
    return "upcoming";
  }

  if (localDate > endDate) {
    return "completed";
  }

  return "current";
}

// =========================================================
// FORMAT DATE WITHOUT TIMEZONE SHIFT
// =========================================================

export function formatAcademicTermDate(
  value: string
): string {
  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(`${value}T00:00:00Z`)
  );
}