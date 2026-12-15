import {
  classTimeToSeconds,
  isClassMeetingOnDate,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  getAvailabilityOccurrence,
} from "@repo/supabase/types/athlete-availability";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import type {
  CalendarWeek,
} from "./weekly-calendar";


// =========================================================
// CONFIGURATION
// =========================================================

export const TEAM_AVAILABILITY_INTERVAL_MINUTES = 30;

export const DEFAULT_TEAM_AVAILABILITY_START_MINUTE =
  7 * 60;

export const DEFAULT_TEAM_AVAILABILITY_END_MINUTE =
  19 * 60;

const MINUTES_PER_DAY = 1440;


// =========================================================
// ATHLETE TYPES
// =========================================================

export type TeamAvailabilityAthlete = {
  id: string;

  displayName: string;

  jerseyNumber: string | null;

  hasClasses: boolean;

  hasAvailability: boolean;

  positions: {
    positionId: string;
    name: string;
    abbreviation: string;
    sortOrder: number;
  }[];
};


// =========================================================
// COMMITMENT TYPES
// =========================================================

export type TeamCommitmentCategory =
  | "academic"
  | "unavailable"
  | "preferred"
  | "avoid";

export type TeamAvailabilityCommitment = {
  id: string;

  teamAthleteId: string;

  date: string;

  title: string;

  category: TeamCommitmentCategory;

  startMinute: number;

  endMinute: number;

  isAllDay: boolean;

  isHardConstraint: boolean;

  priority: number | null;
};


// =========================================================
// ATHLETE INTERVAL EVALUATION
// =========================================================

export type AthleteIntervalAvailability = {
  athleteId: string;

  hasHardConflict: boolean;

  hasAcademicConflict: boolean;

  hasUnavailableConflict: boolean;

  hasPreferredTime: boolean;

  hasAvoidTime: boolean;

  preferenceScore: number;

  academicCommitments: TeamAvailabilityCommitment[];

  unavailableCommitments: TeamAvailabilityCommitment[];

  preferredCommitments: TeamAvailabilityCommitment[];

  avoidCommitments: TeamAvailabilityCommitment[];
};


// =========================================================
// HEATMAP TYPES
// =========================================================

export type TeamAvailabilityLevel =
  | "none"
  | "full"
  | "high"
  | "moderate"
  | "low"
  | "blocked";

export type TeamAvailabilityCell = {
  id: string;

  date: string;

  startMinute: number;

  endMinute: number;

  isWithinTerm: boolean;

  totalAthletes: number;

  blockedCount: number;

  unblockedCount: number;

  academicConflictCount: number;

  unavailableConflictCount: number;

  preferredCount: number;

  avoidCount: number;

  blockedAthleteIds: string[];

  unblockedAthleteIds: string[];

  academicConflictAthleteIds: string[];

  unavailableConflictAthleteIds: string[];

  preferredAthleteIds: string[];

  avoidAthleteIds: string[];

  availabilityPercentage: number;

  preferenceScore: number;

  level: TeamAvailabilityLevel;
};

export type TeamAvailabilityRow = {
  startMinute: number;

  endMinute: number;

  cells: TeamAvailabilityCell[];
};

export type TeamAvailabilityGridSummary = {
  totalAthletes: number;

  athletesWithClasses: number;

  athletesWithoutClasses: number;

  athletesWithAvailability: number;

  athletesWithoutAvailability: number;

  academicCoveragePercentage: number;

  availabilityCoveragePercentage: number;

  totalIntervals: number;

  fullyUnblockedIntervals: number;

  partiallyBlockedIntervals: number;

  fullyBlockedIntervals: number;

  maximumBlockedAthletes: number;

  minimumUnblockedAthletes: number;
};

export type TeamAvailabilityGrid = {
  rows: TeamAvailabilityRow[];

  startMinute: number;

  endMinute: number;

  intervalMinutes: number;

  summary: TeamAvailabilityGridSummary;
};

export type TeamAvailabilityGridOptions = {
  intervalMinutes?: number;

  startMinute?: number;

  endMinute?: number;
};


// =========================================================
// VALIDATION
// =========================================================

function validateInterval(
  startMinute: number,
  endMinute: number
): void {
  if (
    !Number.isFinite(startMinute) ||
    !Number.isFinite(endMinute) ||
    startMinute < 0 ||
    endMinute > MINUTES_PER_DAY ||
    endMinute <= startMinute
  ) {
    throw new Error(
      "Invalid availability time interval."
    );
  }
}

function validateGridOptions(
  intervalMinutes: number,
  startMinute: number,
  endMinute: number
): void {
  validateInterval(startMinute, endMinute);

  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes <= 0 ||
    intervalMinutes > 60 ||
    60 % intervalMinutes !== 0
  ) {
    throw new Error(
      "Availability interval must evenly divide 60 minutes."
    );
  }

  if (
    !Number.isInteger(startMinute) ||
    !Number.isInteger(endMinute) ||
    startMinute % intervalMinutes !== 0 ||
    endMinute % intervalMinutes !== 0
  ) {
    throw new Error(
      "Availability time range must align with the interval size."
    );
  }
}


// =========================================================
// INTERVAL OVERLAP
// =========================================================

export function doTeamAvailabilityIntervalsOverlap(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number
): boolean {
  return (
    firstEnd > firstStart &&
    secondEnd > secondStart &&
    firstStart < secondEnd &&
    firstEnd > secondStart
  );
}

export function getTeamAvailabilityOverlapMinutes(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number
): number {
  return Math.max(
    0,
    Math.min(firstEnd, secondEnd) -
      Math.max(firstStart, secondStart)
  );
}


// =========================================================
// ATHLETE DEDUPLICATION
// =========================================================

export function getUniqueAvailabilityAthletes(
  athletes: TeamAvailabilityAthlete[]
): TeamAvailabilityAthlete[] {
  const uniqueAthletes = new Map<
    string,
    TeamAvailabilityAthlete
  >();

  for (const athlete of athletes) {
    if (!uniqueAthletes.has(athlete.id)) {
      uniqueAthletes.set(
        athlete.id,
        athlete
      );
    }
  }

  return [...uniqueAthletes.values()];
}


// =========================================================
// POSITION FILTERING
// =========================================================

export function filterAvailabilityAthletesByPositions(
  athletes: TeamAvailabilityAthlete[],
  positionIds: string[]
): TeamAvailabilityAthlete[] {
  const uniqueAthletes =
    getUniqueAvailabilityAthletes(athletes);

  if (positionIds.length === 0) {
    return uniqueAthletes;
  }

  const selectedPositions =
    new Set(positionIds);

  return uniqueAthletes.filter(
    (athlete) =>
      athlete.positions.some(
        (position) =>
          selectedPositions.has(
            position.positionId
          )
      )
  );
}


// =========================================================
// EXPLICIT ATHLETE FILTERING
// =========================================================

export function filterAvailabilityAthletesByIds(
  athletes: TeamAvailabilityAthlete[],
  athleteIds: string[]
): TeamAvailabilityAthlete[] {
  const selectedAthletes =
    new Set(athleteIds);

  return getUniqueAvailabilityAthletes(
    athletes
  ).filter(
    (athlete) =>
      selectedAthletes.has(athlete.id)
  );
}


// =========================================================
// ACADEMIC COMMITMENT GENERATION
// =========================================================

export function getTeamAcademicCommitments(
  meetings: ClassCalendarMeeting[],
  week: CalendarWeek
): TeamAvailabilityCommitment[] {
  const commitments:
    TeamAvailabilityCommitment[] = [];

  for (const day of week.days) {
    if (!day.isWithinTerm) {
      continue;
    }

    for (const meeting of meetings) {
      if (
        !isClassMeetingOnDate(
          meeting,
          day.date
        )
      ) {
        continue;
      }

      const startMinute =
        classTimeToSeconds(
          meeting.startTime
        ) / 60;

      const endMinute =
        classTimeToSeconds(
          meeting.endTime
        ) / 60;

      if (endMinute <= startMinute) {
        continue;
      }

      commitments.push({
        id: `academic:${meeting.id}:${day.date}`,

        teamAthleteId:
          meeting.teamAthleteId,

        date: day.date,

        title: meeting.courseName,

        category: "academic",

        startMinute,

        endMinute,

        isAllDay: false,

        isHardConstraint: true,

        priority: null,
      });
    }
  }

  return commitments;
}


// =========================================================
// AVAILABILITY COMMITMENT GENERATION
// =========================================================

export function getTeamAvailabilityCommitments(
  availability: AthleteAvailability[],
  week: CalendarWeek
): TeamAvailabilityCommitment[] {
  const commitments:
    TeamAvailabilityCommitment[] = [];

  for (const day of week.days) {
    for (const rule of availability) {
      const occurrence =
        getAvailabilityOccurrence(
          rule,
          day.date
        );

      if (!occurrence) {
        continue;
      }

      if (
        occurrence.endMinute <=
        occurrence.startMinute
      ) {
        continue;
      }

      commitments.push({
        id: `availability:${rule.id}:${day.date}`,

        teamAthleteId:
          rule.teamAthleteId,

        date: day.date,

        title: rule.title,

        category:
          rule.availabilityType,

        startMinute:
          occurrence.startMinute,

        endMinute:
          occurrence.endMinute,

        isAllDay:
          occurrence.isAllDay,

        isHardConstraint:
          rule.availabilityType ===
          "unavailable",

        priority:
          rule.availabilityType ===
          "unavailable"
            ? null
            : rule.priority,
      });
    }
  }

  return commitments;
}


// =========================================================
// COMBINED TEAM COMMITMENTS
// =========================================================

export function getTeamCommitments(
  meetings: ClassCalendarMeeting[],
  availability: AthleteAvailability[],
  week: CalendarWeek
): TeamAvailabilityCommitment[] {
  const commitments = [
    ...getTeamAcademicCommitments(
      meetings,
      week
    ),

    ...getTeamAvailabilityCommitments(
      availability,
      week
    ),
  ];

  const uniqueCommitments = new Map<
    string,
    TeamAvailabilityCommitment
  >();

  for (const commitment of commitments) {
    uniqueCommitments.set(
      commitment.id,
      commitment
    );
  }

  return [...uniqueCommitments.values()].sort(
    (first, second) =>
      first.date.localeCompare(
        second.date
      ) ||

      first.startMinute -
        second.startMinute ||

      first.endMinute -
        second.endMinute ||

      first.teamAthleteId.localeCompare(
        second.teamAthleteId
      ) ||

      first.id.localeCompare(
        second.id
      )
  );
}


// =========================================================
// COMMITMENT GROUPING
// =========================================================

export function groupTeamCommitmentsByDate(
  commitments: TeamAvailabilityCommitment[]
): Map<string, TeamAvailabilityCommitment[]> {
  const grouped = new Map<
    string,
    TeamAvailabilityCommitment[]
  >();

  for (const commitment of commitments) {
    const existing =
      grouped.get(commitment.date) ?? [];

    existing.push(commitment);

    grouped.set(
      commitment.date,
      existing
    );
  }

  return grouped;
}

export function groupTeamCommitmentsByAthlete(
  commitments: TeamAvailabilityCommitment[]
): Map<string, TeamAvailabilityCommitment[]> {
  const grouped = new Map<
    string,
    TeamAvailabilityCommitment[]
  >();

  for (const commitment of commitments) {
    const existing =
      grouped.get(
        commitment.teamAthleteId
      ) ?? [];

    existing.push(commitment);

    grouped.set(
      commitment.teamAthleteId,
      existing
    );
  }

  return grouped;
}


// =========================================================
// PREFERENCE SCORING
// =========================================================

function getPreferenceCategoryScore(
  commitments: TeamAvailabilityCommitment[],
  startMinute: number,
  endMinute: number
): number {
  if (commitments.length === 0) {
    return 0;
  }

  const duration =
    endMinute - startMinute;

  const boundaries = new Set<number>([
    startMinute,
    endMinute,
  ]);

  for (const commitment of commitments) {
    const overlapStart = Math.max(
      startMinute,
      commitment.startMinute
    );

    const overlapEnd = Math.min(
      endMinute,
      commitment.endMinute
    );

    if (overlapEnd > overlapStart) {
      boundaries.add(overlapStart);
      boundaries.add(overlapEnd);
    }
  }

  const sortedBoundaries =
    [...boundaries].sort(
      (first, second) => first - second
    );

  let weightedMinutes = 0;

  for (
    let index = 0;
    index < sortedBoundaries.length - 1;
    index++
  ) {
    const segmentStart =
      sortedBoundaries[index]!;

    const segmentEnd =
      sortedBoundaries[index + 1]!;

    let maximumPriority = 0;

    for (const commitment of commitments) {
      if (
        doTeamAvailabilityIntervalsOverlap(
          commitment.startMinute,
          commitment.endMinute,
          segmentStart,
          segmentEnd
        )
      ) {
        maximumPriority = Math.max(
          maximumPriority,
          commitment.priority ?? 3
        );
      }
    }

    weightedMinutes +=
      maximumPriority *
      (segmentEnd - segmentStart);
  }

  return weightedMinutes / duration;
}

export function getAthletePreferenceScore(
  preferredCommitments: TeamAvailabilityCommitment[],
  avoidCommitments: TeamAvailabilityCommitment[],
  startMinute: number,
  endMinute: number
): number {
  validateInterval(
    startMinute,
    endMinute
  );

  const preferredScore =
    getPreferenceCategoryScore(
      preferredCommitments,
      startMinute,
      endMinute
    );

  const avoidScore =
    getPreferenceCategoryScore(
      avoidCommitments,
      startMinute,
      endMinute
    );

  return preferredScore - avoidScore;
}


// =========================================================
// INDIVIDUAL ATHLETE INTERVAL EVALUATION
// =========================================================

export function evaluateAthleteAvailabilityInterval(
  athleteId: string,
  commitments: TeamAvailabilityCommitment[],
  date: string,
  startMinute: number,
  endMinute: number
): AthleteIntervalAvailability {
  validateInterval(
    startMinute,
    endMinute
  );

  const overlappingCommitments =
    commitments.filter(
      (commitment) =>
        commitment.teamAthleteId ===
          athleteId &&

        commitment.date === date &&

        doTeamAvailabilityIntervalsOverlap(
          commitment.startMinute,
          commitment.endMinute,
          startMinute,
          endMinute
        )
    );

  const academicCommitments =
    overlappingCommitments.filter(
      (commitment) =>
        commitment.category ===
        "academic"
    );

  const unavailableCommitments =
    overlappingCommitments.filter(
      (commitment) =>
        commitment.category ===
        "unavailable"
    );

  const preferredCommitments =
    overlappingCommitments.filter(
      (commitment) =>
        commitment.category ===
        "preferred"
    );

  const avoidCommitments =
    overlappingCommitments.filter(
      (commitment) =>
        commitment.category ===
        "avoid"
    );

  const hasAcademicConflict =
    academicCommitments.length > 0;

  const hasUnavailableConflict =
    unavailableCommitments.length > 0;

  const hasHardConflict =
    hasAcademicConflict ||
    hasUnavailableConflict;

  const preferenceScore =
    hasHardConflict
      ? 0
      : getAthletePreferenceScore(
          preferredCommitments,
          avoidCommitments,
          startMinute,
          endMinute
        );

  return {
    athleteId,

    hasHardConflict,

    hasAcademicConflict,

    hasUnavailableConflict,

    hasPreferredTime:
      preferredCommitments.length > 0,

    hasAvoidTime:
      avoidCommitments.length > 0,

    preferenceScore,

    academicCommitments,

    unavailableCommitments,

    preferredCommitments,

    avoidCommitments,
  };
}


// =========================================================
// AVAILABILITY LEVEL
// =========================================================

export function getTeamAvailabilityLevel(
  totalAthletes: number,
  unblockedCount: number
): TeamAvailabilityLevel {
  if (totalAthletes === 0) {
    return "none";
  }

  if (unblockedCount === 0) {
    return "blocked";
  }

  if (unblockedCount === totalAthletes) {
    return "full";
  }

  const percentage =
    (unblockedCount / totalAthletes) *
    100;

  if (percentage >= 75) {
    return "high";
  }

  if (percentage >= 50) {
    return "moderate";
  }

  return "low";
}


// =========================================================
// TEAM INTERVAL EVALUATION
// =========================================================

export function evaluateTeamAvailabilityInterval(
  athletes: TeamAvailabilityAthlete[],
  commitments: TeamAvailabilityCommitment[],
  date: string,
  startMinute: number,
  endMinute: number,
  isWithinTerm = true
): TeamAvailabilityCell {
  validateInterval(
    startMinute,
    endMinute
  );

  const uniqueAthletes =
    getUniqueAvailabilityAthletes(
      athletes
    );

  const commitmentsByAthlete =
    groupTeamCommitmentsByAthlete(
      commitments.filter(
        (commitment) =>
          commitment.date === date
      )
    );

  const blockedAthleteIds: string[] = [];

  const unblockedAthleteIds: string[] = [];

  const academicConflictAthleteIds:
    string[] = [];

  const unavailableConflictAthleteIds:
    string[] = [];

  const preferredAthleteIds: string[] = [];

  const avoidAthleteIds: string[] = [];

  let preferenceScore = 0;

  for (const athlete of uniqueAthletes) {
    const evaluation =
      evaluateAthleteAvailabilityInterval(
        athlete.id,

        commitmentsByAthlete.get(
          athlete.id
        ) ?? [],

        date,

        startMinute,

        endMinute
      );

    if (evaluation.hasHardConflict) {
      blockedAthleteIds.push(
        athlete.id
      );
    } else {
      unblockedAthleteIds.push(
        athlete.id
      );
    }

    if (evaluation.hasAcademicConflict) {
      academicConflictAthleteIds.push(
        athlete.id
      );
    }

    if (
      evaluation.hasUnavailableConflict
    ) {
      unavailableConflictAthleteIds.push(
        athlete.id
      );
    }

    if (evaluation.hasPreferredTime) {
      preferredAthleteIds.push(
        athlete.id
      );
    }

    if (evaluation.hasAvoidTime) {
      avoidAthleteIds.push(
        athlete.id
      );
    }

    preferenceScore +=
      evaluation.preferenceScore;
  }

  const totalAthletes =
    uniqueAthletes.length;

  const blockedCount =
    blockedAthleteIds.length;

  const unblockedCount =
    unblockedAthleteIds.length;

  const availabilityPercentage =
    totalAthletes > 0
      ? (unblockedCount /
          totalAthletes) *
        100
      : 0;

  return {
    id: `${date}:${startMinute}:${endMinute}`,

    date,

    startMinute,

    endMinute,

    isWithinTerm,

    totalAthletes,

    blockedCount,

    unblockedCount,

    academicConflictCount:
      academicConflictAthleteIds.length,

    unavailableConflictCount:
      unavailableConflictAthleteIds.length,

    preferredCount:
      preferredAthleteIds.length,

    avoidCount:
      avoidAthleteIds.length,

    blockedAthleteIds,

    unblockedAthleteIds,

    academicConflictAthleteIds,

    unavailableConflictAthleteIds,

    preferredAthleteIds,

    avoidAthleteIds,

    availabilityPercentage,

    preferenceScore,

    level: getTeamAvailabilityLevel(
      totalAthletes,
      unblockedCount
    ),
  };
}


// =========================================================
// GRID SUMMARY
// =========================================================

export function getTeamAvailabilityGridSummary(
  athletes: TeamAvailabilityAthlete[],
  rows: TeamAvailabilityRow[]
): TeamAvailabilityGridSummary {
  const uniqueAthletes =
    getUniqueAvailabilityAthletes(
      athletes
    );

  const totalAthletes =
    uniqueAthletes.length;

  const athletesWithClasses =
    uniqueAthletes.filter(
      (athlete) => athlete.hasClasses
    ).length;

  const athletesWithAvailability =
    uniqueAthletes.filter(
      (athlete) =>
        athlete.hasAvailability
    ).length;

  const cells = rows.flatMap(
    (row) => row.cells
  ).filter(
    (cell) => cell.totalAthletes > 0
  );

  let fullyUnblockedIntervals = 0;

  let partiallyBlockedIntervals = 0;

  let fullyBlockedIntervals = 0;

  let maximumBlockedAthletes = 0;

  let minimumUnblockedAthletes =
    cells.length > 0
      ? totalAthletes
      : 0;

  for (const cell of cells) {
    if (cell.blockedCount === 0) {
      fullyUnblockedIntervals++;
    } else if (
      cell.unblockedCount === 0
    ) {
      fullyBlockedIntervals++;
    } else {
      partiallyBlockedIntervals++;
    }

    maximumBlockedAthletes = Math.max(
      maximumBlockedAthletes,
      cell.blockedCount
    );

    minimumUnblockedAthletes = Math.min(
      minimumUnblockedAthletes,
      cell.unblockedCount
    );
  }

  return {
    totalAthletes,

    athletesWithClasses,

    athletesWithoutClasses:
      totalAthletes -
      athletesWithClasses,

    athletesWithAvailability,

    athletesWithoutAvailability:
      totalAthletes -
      athletesWithAvailability,

    academicCoveragePercentage:
      totalAthletes > 0
        ? (athletesWithClasses /
            totalAthletes) *
          100
        : 0,

    availabilityCoveragePercentage:
      totalAthletes > 0
        ? (athletesWithAvailability /
            totalAthletes) *
          100
        : 0,

    totalIntervals:
      cells.length,

    fullyUnblockedIntervals,

    partiallyBlockedIntervals,

    fullyBlockedIntervals,

    maximumBlockedAthletes,

    minimumUnblockedAthletes,
  };
}


// =========================================================
// BUILD TEAM AVAILABILITY GRID
// =========================================================

export function buildTeamAvailabilityGrid(
  athletes: TeamAvailabilityAthlete[],
  meetings: ClassCalendarMeeting[],
  availability: AthleteAvailability[],
  week: CalendarWeek,
  options: TeamAvailabilityGridOptions = {}
): TeamAvailabilityGrid {
  const intervalMinutes =
    options.intervalMinutes ??
    TEAM_AVAILABILITY_INTERVAL_MINUTES;

  const startMinute =
    options.startMinute ??
    DEFAULT_TEAM_AVAILABILITY_START_MINUTE;

  const endMinute =
    options.endMinute ??
    DEFAULT_TEAM_AVAILABILITY_END_MINUTE;

  validateGridOptions(
    intervalMinutes,
    startMinute,
    endMinute
  );

  const uniqueAthletes =
    getUniqueAvailabilityAthletes(
      athletes
    );

  const athleteIds = new Set(
    uniqueAthletes.map(
      (athlete) => athlete.id
    )
  );

  const selectedMeetings =
    meetings.filter(
      (meeting) =>
        athleteIds.has(
          meeting.teamAthleteId
        )
    );

  const selectedAvailability =
    availability.filter(
      (rule) =>
        athleteIds.has(
          rule.teamAthleteId
        )
    );

  const commitments =
    getTeamCommitments(
      selectedMeetings,
      selectedAvailability,
      week
    );

  const commitmentsByDate =
    groupTeamCommitmentsByDate(
      commitments
    );

  const rows: TeamAvailabilityRow[] = [];

  for (
    let minute = startMinute;
    minute < endMinute;
    minute += intervalMinutes
  ) {
    const intervalEnd =
      minute + intervalMinutes;

    const cells = week.days.map(
      (day) =>
        evaluateTeamAvailabilityInterval(
          uniqueAthletes,

          commitmentsByDate.get(
            day.date
          ) ?? [],

          day.date,

          minute,

          intervalEnd,

          day.isWithinTerm
        )
    );

    rows.push({
      startMinute: minute,

      endMinute: intervalEnd,

      cells,
    });
  }

  return {
    rows,

    startMinute,

    endMinute,

    intervalMinutes,

    summary:
      getTeamAvailabilityGridSummary(
        uniqueAthletes,
        rows
      ),
  };
}


// =========================================================
// GET FULLY UNBLOCKED INTERVALS
// =========================================================

export function getFullyUnblockedTeamIntervals(
  grid: TeamAvailabilityGrid
): TeamAvailabilityCell[] {
  return grid.rows.flatMap(
    (row) => row.cells
  ).filter(
    (cell) =>
      cell.totalAthletes > 0 &&
      cell.blockedCount === 0
  );
}


// =========================================================
// GET BEST INDIVIDUAL INTERVALS
// =========================================================

export function getBestTeamAvailabilityIntervals(
  grid: TeamAvailabilityGrid,
  limit = 10
): TeamAvailabilityCell[] {
  if (
    !Number.isInteger(limit) ||
    limit <= 0
  ) {
    return [];
  }

  return grid.rows.flatMap(
    (row) => row.cells
  ).filter(
    (cell) =>
      cell.totalAthletes > 0 &&
      cell.unblockedCount > 0
  ).sort(
    (first, second) =>
      second.unblockedCount -
        first.unblockedCount ||

      second.preferenceScore -
        first.preferenceScore ||

      first.date.localeCompare(
        second.date
      ) ||

      first.startMinute -
        second.startMinute
  ).slice(0, limit);
}