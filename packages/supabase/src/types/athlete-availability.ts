import type {
  Database,
} from "../database.types";

import {
  classTimeToSeconds,
  formatClassTimeRange,
  getISOWeekday,
  formatClassWeekday,
} from "./class-schedules";

import type {
  ClassWeekday,
} from "./class-schedules";


// =========================================================
// DATABASE TYPES
// =========================================================

export type AthleteAvailabilityRow =
  Database["synq"]["Tables"]["athlete_availability"]["Row"];


// =========================================================
// AVAILABILITY TYPES
// =========================================================

export const AVAILABILITY_TYPES = [
  {
    value: "unavailable",
    label: "Unavailable",
    description: "Hard scheduling constraint",
  },
  {
    value: "preferred",
    label: "Preferred",
    description: "Preferred scheduling window",
  },
  {
    value: "avoid",
    label: "Avoid",
    description: "Discouraged scheduling window",
  },
] as const;

export type AvailabilityType =
  (typeof AVAILABILITY_TYPES)[number]["value"];


// =========================================================
// RECURRENCE TYPES
// =========================================================

export const AVAILABILITY_RECURRENCE_TYPES = [
  {
    value: "one_time",
    label: "One time",
  },
  {
    value: "weekly",
    label: "Weekly",
  },
  {
    value: "daily",
    label: "Daily",
  },
] as const;

export type AvailabilityRecurrenceType =
  (typeof AVAILABILITY_RECURRENCE_TYPES)[number]["value"];


// =========================================================
// PRIORITIES
// =========================================================

export const AVAILABILITY_PRIORITIES = [
  { value: 1, label: "Very low" },
  { value: 2, label: "Low" },
  { value: 3, label: "Normal" },
  { value: 4, label: "High" },
  { value: 5, label: "Very high" },
] as const;

export type AvailabilityPriority =
  (typeof AVAILABILITY_PRIORITIES)[number]["value"];


// =========================================================
// APPLICATION TYPES
// =========================================================

export type AthleteAvailability = {
  id: string;

  teamAthleteId: string;
  teamId: string;
  organizationId: string;

  title: string;
  description: string | null;

  availabilityType: AvailabilityType;
  recurrenceType: AvailabilityRecurrenceType;

  dayOfWeek: ClassWeekday | null;

  isAllDay: boolean;

  startTime: string | null;
  endTime: string | null;

  effectiveStartDate: string;
  effectiveEndDate: string;

  priority: AvailabilityPriority;

  isActive: boolean;

  createdAt: string;
  updatedAt: string;
};


// =========================================================
// CREATE INPUT
// =========================================================

export type CreateAthleteAvailabilityInput = {
  teamAthleteId: string;

  title: string;
  description: string;

  availabilityType: AvailabilityType;
  recurrenceType: AvailabilityRecurrenceType;

  daysOfWeek: ClassWeekday[];

  isAllDay: boolean;

  startTime: string | null;
  endTime: string | null;

  effectiveStartDate: string;
  effectiveEndDate: string;

  priority: AvailabilityPriority;
};


// =========================================================
// UPDATE INPUT
// =========================================================

export type UpdateAthleteAvailabilityInput =
  Omit<
    CreateAthleteAvailabilityInput,
    "teamAthleteId" | "daysOfWeek"
  > & {
    availabilityId: string;

    dayOfWeek: ClassWeekday | null;
  };


// =========================================================
// DATE RANGE
// =========================================================

export type AvailabilityDateRange = {
  startDate: string;
  endDate: string;
};


// =========================================================
// RULE STATUS
// =========================================================

export type AvailabilityRuleStatus =
  | "active"
  | "upcoming"
  | "expired"
  | "disabled";


// =========================================================
// SUMMARY
// =========================================================

export type AthleteAvailabilitySummary = {
  totalRules: number;

  enabledRules: number;
  disabledRules: number;

  activeRules: number;
  upcomingRules: number;
  expiredRules: number;

  unavailableRules: number;
  preferredRules: number;
  avoidRules: number;

  oneTimeRules: number;
  weeklyRules: number;
  dailyRules: number;

  allDayRules: number;

  athletesWithRules: number;
};


// =========================================================
// DATE-SPECIFIC OCCURRENCE
// =========================================================

export type AvailabilityOccurrence = {
  id: string;

  availabilityId: string;

  teamAthleteId: string;

  date: string;

  title: string;

  availabilityType: AvailabilityType;

  priority: AvailabilityPriority;

  isAllDay: boolean;

  startMinute: number;
  endMinute: number;
};


// =========================================================
// TYPE GUARDS
// =========================================================

export function isAvailabilityType(
  value: unknown
): value is AvailabilityType {

  return AVAILABILITY_TYPES.some(
    (type) => type.value === value
  );
}


export function isAvailabilityRecurrenceType(
  value: unknown
): value is AvailabilityRecurrenceType {

  return AVAILABILITY_RECURRENCE_TYPES.some(
    (type) => type.value === value
  );
}


export function isAvailabilityPriority(
  value: unknown
): value is AvailabilityPriority {

  return AVAILABILITY_PRIORITIES.some(
    (priority) => priority.value === value
  );
}


// =========================================================
// FORMATTERS
// =========================================================

export function formatAvailabilityType(
  value: AvailabilityType
): string {

  return (
    AVAILABILITY_TYPES.find(
      (type) => type.value === value
    )?.label ?? value
  );
}


export function formatAvailabilityRecurrenceType(
  value: AvailabilityRecurrenceType
): string {

  return (
    AVAILABILITY_RECURRENCE_TYPES.find(
      (type) => type.value === value
    )?.label ?? value
  );
}


export function formatAvailabilityPriority(
  value: AvailabilityPriority
): string {

  return (
    AVAILABILITY_PRIORITIES.find(
      (priority) => priority.value === value
    )?.label ?? String(value)
  );
}


export function formatAvailabilityRecurrence(
  availability: AthleteAvailability
): string {

  switch (availability.recurrenceType) {

    case "one_time":
      return "One time";

    case "daily":
      return "Every day";

    case "weekly":

      return availability.dayOfWeek !== null

        ? `Every ${formatClassWeekday(
            availability.dayOfWeek
          )}`

        : "Weekly";

  }
}


export function formatAvailabilityTime(
  availability: AthleteAvailability
): string {

  if (availability.isAllDay) {
    return "All day";
  }

  if (
    availability.startTime === null ||
    availability.endTime === null
  ) {
    return "Time unavailable";
  }

  return formatClassTimeRange(
    availability.startTime,
    availability.endTime
  );
}


// =========================================================
// HARD CONSTRAINT
// =========================================================

export function isHardAvailabilityConstraint(
  availability: AthleteAvailability
): boolean {

  return (
    availability.availabilityType ===
    "unavailable"
  );
}


// =========================================================
// RULE STATUS
// =========================================================

export function getAvailabilityRuleStatus(
  availability: AthleteAvailability,
  date: string
): AvailabilityRuleStatus {

  if (!availability.isActive) {
    return "disabled";
  }

  if (
    date < availability.effectiveStartDate
  ) {
    return "upcoming";
  }

  if (
    date > availability.effectiveEndDate
  ) {
    return "expired";
  }

  return "active";
}


// =========================================================
// DATE APPLICABILITY
// =========================================================

export function isAvailabilityOnDate(
  availability: AthleteAvailability,
  date: string
): boolean {

  if (!availability.isActive) {
    return false;
  }

  if (
    date < availability.effectiveStartDate ||
    date > availability.effectiveEndDate
  ) {
    return false;
  }

  switch (availability.recurrenceType) {

    case "one_time":

      return (
        date ===
        availability.effectiveStartDate
      );

    case "daily":

      return true;

    case "weekly":

      return (
        availability.dayOfWeek !== null &&

        getISOWeekday(date) ===
          availability.dayOfWeek
      );

  }
}


// =========================================================
// DATE RANGE OVERLAP
// =========================================================

export function doesAvailabilityOverlapDateRange(
  availability: AthleteAvailability,
  range: AvailabilityDateRange
): boolean {

  return (
    availability.effectiveStartDate <=
      range.endDate &&

    availability.effectiveEndDate >=
      range.startDate
  );
}


// =========================================================
// TIME RANGE
// =========================================================

export function getAvailabilityTimeRange(
  availability: AthleteAvailability
): {
  startMinute: number;
  endMinute: number;
} {

  if (availability.isAllDay) {

    return {
      startMinute: 0,
      endMinute: 1440,
    };

  }

  if (
    availability.startTime === null ||
    availability.endTime === null
  ) {

    throw new Error(
      "Invalid availability time range."
    );

  }

  const startMinute =
    classTimeToSeconds(
      availability.startTime
    ) / 60;

  const endMinute =
    classTimeToSeconds(
      availability.endTime
    ) / 60;

  if (
    !Number.isFinite(startMinute) ||
    !Number.isFinite(endMinute) ||
    startMinute < 0 ||
    endMinute > 1440 ||
    endMinute <= startMinute
  ) {

    throw new Error(
      "Invalid availability time range."
    );

  }

  return {
    startMinute,
    endMinute,
  };
}


// =========================================================
// TIME OVERLAP
// =========================================================

export function doesAvailabilityOverlapTime(
  availability: AthleteAvailability,

  date: string,

  startMinute: number,
  endMinute: number
): boolean {

  if (
    !Number.isFinite(startMinute) ||
    !Number.isFinite(endMinute) ||
    startMinute < 0 ||
    endMinute > 1440 ||
    endMinute <= startMinute
  ) {

    throw new Error(
      "Invalid comparison time range."
    );

  }

  if (
    !isAvailabilityOnDate(
      availability,
      date
    )
  ) {
    return false;
  }

  const range =
    getAvailabilityTimeRange(
      availability
    );

  return (
    range.startMinute < endMinute &&

    startMinute < range.endMinute
  );
}


// =========================================================
// CREATE DATE-SPECIFIC OCCURRENCE
// =========================================================

export function getAvailabilityOccurrence(
  availability: AthleteAvailability,
  date: string
): AvailabilityOccurrence | null {

  if (
    !isAvailabilityOnDate(
      availability,
      date
    )
  ) {
    return null;
  }

  const {
    startMinute,
    endMinute,
  } =
    getAvailabilityTimeRange(
      availability
    );

  return {
    id: `${availability.id}:${date}`,

    availabilityId:
      availability.id,

    teamAthleteId:
      availability.teamAthleteId,

    date,

    title:
      availability.title,

    availabilityType:
      availability.availabilityType,

    priority:
      availability.priority,

    isAllDay:
      availability.isAllDay,

    startMinute,
    endMinute,
  };
}


// =========================================================
// GET ALL OCCURRENCES FOR DATE
// =========================================================

export function getAvailabilityOccurrencesForDate(
  availability: AthleteAvailability[],
  date: string
): AvailabilityOccurrence[] {

  const occurrences:
    AvailabilityOccurrence[] = [];

  for (const rule of availability) {

    const occurrence =
      getAvailabilityOccurrence(
        rule,
        date
      );

    if (occurrence) {
      occurrences.push(occurrence);
    }

  }

  return occurrences.sort(
    (a, b) =>
      a.startMinute - b.startMinute ||
      a.endMinute - b.endMinute ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id)
  );
}


// =========================================================
// GROUP BY ATHLETE
// =========================================================

export function groupAvailabilityByAthlete(
  availability: AthleteAvailability[]
): Map<string, AthleteAvailability[]> {

  const grouped =
    new Map<string, AthleteAvailability[]>();

  for (const rule of availability) {

    const existing =
      grouped.get(
        rule.teamAthleteId
      );

    if (existing) {

      existing.push(rule);

    } else {

      grouped.set(
        rule.teamAthleteId,
        [rule]
      );

    }

  }

  return grouped;
}


// =========================================================
// AVAILABILITY SUMMARY
// =========================================================

export function getAthleteAvailabilitySummary(
  availability: AthleteAvailability[],
  date: string
): AthleteAvailabilitySummary {

  const summary: AthleteAvailabilitySummary = {
    totalRules: availability.length,

    enabledRules: 0,
    disabledRules: 0,

    activeRules: 0,
    upcomingRules: 0,
    expiredRules: 0,

    unavailableRules: 0,
    preferredRules: 0,
    avoidRules: 0,

    oneTimeRules: 0,
    weeklyRules: 0,
    dailyRules: 0,

    allDayRules: 0,

    athletesWithRules: 0,
  };

  const athleteIds =
    new Set<string>();

  for (const rule of availability) {

    athleteIds.add(
      rule.teamAthleteId
    );

    if (rule.isActive) {

      summary.enabledRules++;

    } else {

      summary.disabledRules++;

    }

    const status =
      getAvailabilityRuleStatus(
        rule,
        date
      );

    switch (status) {

      case "active":
        summary.activeRules++;
        break;

      case "upcoming":
        summary.upcomingRules++;
        break;

      case "expired":
        summary.expiredRules++;
        break;

    }

    switch (rule.availabilityType) {

      case "unavailable":
        summary.unavailableRules++;
        break;

      case "preferred":
        summary.preferredRules++;
        break;

      case "avoid":
        summary.avoidRules++;
        break;

    }

    switch (rule.recurrenceType) {

      case "one_time":
        summary.oneTimeRules++;
        break;

      case "weekly":
        summary.weeklyRules++;
        break;

      case "daily":
        summary.dailyRules++;
        break;

    }

    if (rule.isAllDay) {
      summary.allDayRules++;
    }

  }

  summary.athletesWithRules =
    athleteIds.size;

  return summary;
}