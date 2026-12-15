import {
  evaluateAthleteAvailabilityInterval,
  getTeamCommitments,
  getUniqueAvailabilityAthletes,
  groupTeamCommitmentsByAthlete,
} from "./team-availability";

import type {
  AthleteIntervalAvailability,
  TeamAvailabilityAthlete,
  TeamAvailabilityCell,
  TeamAvailabilityCommitment,
} from "./team-availability";

import type {
  CalendarWeek,
} from "./weekly-calendar";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";


// =========================================================
// DETAIL TYPES
// =========================================================

export type TeamAvailabilityDetailFilter =
  | "all"
  | "blocked"
  | "unblocked"
  | "academic"
  | "unavailable"
  | "preferred"
  | "avoid";

export type TeamAvailabilityDetailSort =
  | "conflicts"
  | "name"
  | "jersey"
  | "preference";

export type TeamAvailabilityAthleteDetail = {
  athlete: TeamAvailabilityAthlete;

  evaluation: AthleteIntervalAvailability;

  commitments: TeamAvailabilityCommitment[];

  hardConflictCount: number;

  softPreferenceCount: number;
};

export type TeamAvailabilityDetailCounts = Record<
  TeamAvailabilityDetailFilter,
  number
>;


// =========================================================
// COMMITMENT SORTING
// =========================================================

const CATEGORY_ORDER = {
  academic: 0,
  unavailable: 1,
  preferred: 2,
  avoid: 3,
} as const;

function sortCommitments(
  commitments: TeamAvailabilityCommitment[]
): TeamAvailabilityCommitment[] {
  return [...commitments].sort(
    (first, second) =>
      CATEGORY_ORDER[first.category] -
        CATEGORY_ORDER[second.category] ||

      first.startMinute -
        second.startMinute ||

      first.endMinute -
        second.endMinute ||

      first.title.localeCompare(
        second.title
      ) ||

      first.id.localeCompare(
        second.id
      )
  );
}


// =========================================================
// BUILD INTERVAL DETAILS
// =========================================================

export function buildTeamAvailabilityIntervalDetails(
  athletes: TeamAvailabilityAthlete[],
  meetings: ClassCalendarMeeting[],
  availability: AthleteAvailability[],
  week: CalendarWeek,
  cell: TeamAvailabilityCell
): TeamAvailabilityAthleteDetail[] {
  const uniqueAthletes =
    getUniqueAvailabilityAthletes(
      athletes
    );

  const athleteIds = new Set(
    uniqueAthletes.map(
      (athlete) => athlete.id
    )
  );

  const selectedDay = week.days.find(
    (day) => day.date === cell.date
  );

  if (!selectedDay) {
    return [];
  }

  const selectedDayWeek: CalendarWeek = {
    startDate: selectedDay.date,

    endDate: selectedDay.date,

    days: [selectedDay],
  };

  const commitments =
    getTeamCommitments(
      meetings.filter(
        (meeting) =>
          athleteIds.has(
            meeting.teamAthleteId
          )
      ),

      availability.filter(
        (rule) =>
          athleteIds.has(
            rule.teamAthleteId
          )
      ),

      selectedDayWeek
    );

  const commitmentsByAthlete =
    groupTeamCommitmentsByAthlete(
      commitments
    );

  return uniqueAthletes.map(
    (athlete) => {
      const evaluation =
        evaluateAthleteAvailabilityInterval(
          athlete.id,

          commitmentsByAthlete.get(
            athlete.id
          ) ?? [],

          cell.date,

          cell.startMinute,

          cell.endMinute
        );

      const overlappingCommitments =
        sortCommitments([
          ...evaluation.academicCommitments,

          ...evaluation.unavailableCommitments,

          ...evaluation.preferredCommitments,

          ...evaluation.avoidCommitments,
        ]);

      return {
        athlete,

        evaluation,

        commitments:
          overlappingCommitments,

        hardConflictCount:
          evaluation.academicCommitments.length +
          evaluation.unavailableCommitments.length,

        softPreferenceCount:
          evaluation.preferredCommitments.length +
          evaluation.avoidCommitments.length,
      };
    }
  );
}


// =========================================================
// FILTER MATCHING
// =========================================================

function matchesDetailFilter(
  detail: TeamAvailabilityAthleteDetail,
  filter: TeamAvailabilityDetailFilter
): boolean {
  const evaluation =
    detail.evaluation;

  switch (filter) {
    case "all":
      return true;

    case "blocked":
      return evaluation.hasHardConflict;

    case "unblocked":
      return !evaluation.hasHardConflict;

    case "academic":
      return evaluation.hasAcademicConflict;

    case "unavailable":
      return evaluation.hasUnavailableConflict;

    case "preferred":
      return evaluation.hasPreferredTime;

    case "avoid":
      return evaluation.hasAvoidTime;
  }
}


// =========================================================
// SEARCH MATCHING
// =========================================================

function matchesDetailSearch(
  detail: TeamAvailabilityAthleteDetail,
  search: string
): boolean {
  const normalizedSearch =
    search.trim().toLowerCase();

  if (!normalizedSearch) {
    return true;
  }

  const athlete =
    detail.athlete;

  const searchableValues = [
    athlete.displayName,

    athlete.jerseyNumber ?? "",

    ...athlete.positions.flatMap(
      (position) => [
        position.name,
        position.abbreviation,
      ]
    ),

    ...detail.commitments.map(
      (commitment) =>
        commitment.title
    ),
  ];

  const searchableText =
    searchableValues
      .join(" ")
      .toLowerCase();

  return normalizedSearch
    .split(/\s+/)
    .every(
      (term) =>
        searchableText.includes(term)
    );
}


// =========================================================
// FILTER DETAILS
// =========================================================

export function filterTeamAvailabilityDetails(
  details: TeamAvailabilityAthleteDetail[],
  filter: TeamAvailabilityDetailFilter,
  search = ""
): TeamAvailabilityAthleteDetail[] {
  return details.filter(
    (detail) =>
      matchesDetailFilter(
        detail,
        filter
      ) &&

      matchesDetailSearch(
        detail,
        search
      )
  );
}


// =========================================================
// FILTER COUNTS
// =========================================================

export function getTeamAvailabilityDetailCounts(
  details: TeamAvailabilityAthleteDetail[]
): TeamAvailabilityDetailCounts {
  return {
    all: details.length,

    blocked: details.filter(
      (detail) =>
        detail.evaluation.hasHardConflict
    ).length,

    unblocked: details.filter(
      (detail) =>
        !detail.evaluation.hasHardConflict
    ).length,

    academic: details.filter(
      (detail) =>
        detail.evaluation.hasAcademicConflict
    ).length,

    unavailable: details.filter(
      (detail) =>
        detail.evaluation.hasUnavailableConflict
    ).length,

    preferred: details.filter(
      (detail) =>
        detail.evaluation.hasPreferredTime
    ).length,

    avoid: details.filter(
      (detail) =>
        detail.evaluation.hasAvoidTime
    ).length,
  };
}


// =========================================================
// NAME SORTING
// =========================================================

function compareAthleteNames(
  first: TeamAvailabilityAthleteDetail,
  second: TeamAvailabilityAthleteDetail
): number {
  return (
    first.athlete.displayName.localeCompare(
      second.athlete.displayName
    ) ||

    first.athlete.id.localeCompare(
      second.athlete.id
    )
  );
}


// =========================================================
// JERSEY SORTING
// =========================================================

function compareJerseyNumbers(
  first: TeamAvailabilityAthleteDetail,
  second: TeamAvailabilityAthleteDetail
): number {
  const firstNumber =
    first.athlete.jerseyNumber;

  const secondNumber =
    second.athlete.jerseyNumber;

  if (
    firstNumber === null &&
    secondNumber === null
  ) {
    return compareAthleteNames(
      first,
      second
    );
  }

  if (firstNumber === null) {
    return 1;
  }

  if (secondNumber === null) {
    return -1;
  }

  return (
    firstNumber.localeCompare(
      secondNumber,
      undefined,
      {
        numeric: true,
        sensitivity: "base",
      }
    ) ||

    compareAthleteNames(
      first,
      second
    )
  );
}


// =========================================================
// SORT DETAILS
// =========================================================

export function sortTeamAvailabilityDetails(
  details: TeamAvailabilityAthleteDetail[],
  sort: TeamAvailabilityDetailSort
): TeamAvailabilityAthleteDetail[] {
  return [...details].sort(
    (first, second) => {
      switch (sort) {
        case "name":
          return compareAthleteNames(
            first,
            second
          );

        case "jersey":
          return compareJerseyNumbers(
            first,
            second
          );

        case "preference":
          return (
            Number(
              first.evaluation.hasHardConflict
            ) -

            Number(
              second.evaluation.hasHardConflict
            ) ||

            second.evaluation.preferenceScore -
              first.evaluation.preferenceScore ||

            compareAthleteNames(
              first,
              second
            )
          );

        case "conflicts":
          return (
            Number(
              second.evaluation.hasHardConflict
            ) -

            Number(
              first.evaluation.hasHardConflict
            ) ||

            second.hardConflictCount -
              first.hardConflictCount ||

            compareAthleteNames(
              first,
              second
            )
          );
      }
    }
  );
}