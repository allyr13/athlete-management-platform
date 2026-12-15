import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import type {
  ScheduledEventType,
} from "@repo/supabase/types/scheduled-events";


// =========================================================
// CONFLICT TYPES
// =========================================================

export const SCHEDULING_CONFLICT_TYPES = [
  {
    value: "academic",
    label: "Academic conflict",
    severity: "hard",
    color: "#DC2626",
  },
  {
    value: "unavailable",
    label: "Availability conflict",
    severity: "hard",
    color: "#EA580C",
  },
  {
    value: "scheduled_event",
    label: "Overlapping scheduled event",
    severity: "hard",
    color: "#DC2626",
  },
  {
    value: "avoid",
    label: "Scheduling preference",
    severity: "soft",
    color: "#D97706",
  },
] as const;


// =========================================================
// BASE TYPES
// =========================================================

export type SchedulingConflictType =
  (typeof SCHEDULING_CONFLICT_TYPES)[number]["value"];

export type SchedulingConflictSeverity =
  | "hard"
  | "soft";


// =========================================================
// SCHEDULING WINDOW
// =========================================================

export type SchedulingWindow = {
  date: string;

  startMinute: number;

  endMinute: number;
};


// =========================================================
// SCHEDULING CANDIDATE
// =========================================================

export type SchedulingCandidate =
  SchedulingWindow & {
    teamId: string;

    organizationId: string;

    title: string;

    eventType: ScheduledEventType;

    practiceGroupIds: readonly string[];

    excludedScheduledEventId?: string;
  };


// =========================================================
// CONFLICT SOURCE
// =========================================================

export type SchedulingConflictSource = {
  id: string;

  title: string;

  date: string;

  startMinute: number;

  endMinute: number;

  location: string | null;

  isAllDay: boolean;

  priority: number | null;
};


// =========================================================
// INDIVIDUAL CONFLICT
// =========================================================

export type SchedulingConflict = {
  id: string;

  type: SchedulingConflictType;

  severity: SchedulingConflictSeverity;

  athlete: RosterAthlete;

  teamAthleteId: string;

  source: SchedulingConflictSource;

  candidateWindow: SchedulingWindow;

  overlapStartMinute: number;

  overlapEndMinute: number;

  overlapMinutes: number;

  message: string;
};


// =========================================================
// CONFLICT CREATION INPUT
// =========================================================

export type CreateSchedulingConflictInput = {
  type: SchedulingConflictType;

  athlete: RosterAthlete;

  source: SchedulingConflictSource;

  candidateWindow: SchedulingWindow;
};


// =========================================================
// ATHLETE CONFLICT RESULT
// =========================================================

export type AthleteSchedulingConflictResult = {
  athlete: RosterAthlete;

  conflicts: SchedulingConflict[];

  hardConflicts: SchedulingConflict[];

  softConflicts: SchedulingConflict[];

  hasHardConflict: boolean;

  hasSoftConflict: boolean;

  hasConflict: boolean;

  isUnblocked: boolean;
};


// =========================================================
// CONFLICT SUMMARY
// =========================================================

export type SchedulingConflictSummary = {
  totalAthletes: number;

  totalConflicts: number;

  totalHardConflicts: number;

  totalSoftConflicts: number;

  academicConflictCount: number;

  unavailableConflictCount: number;

  scheduledEventConflictCount: number;

  avoidConflictCount: number;

  affectedAthleteCount: number;

  hardConflictAthleteCount: number;

  softConflictAthleteCount: number;

  unblockedAthleteCount: number;

  availabilityPercentage: number;

  conflictPercentage: number;

  hasParticipants: boolean;

  hasConflicts: boolean;

  hasHardConflicts: boolean;

  hasSoftConflicts: boolean;

  isConflictFree: boolean;

  isFullyUnblocked: boolean;
};


// =========================================================
// COMPLETE CONFLICT EVALUATION
// =========================================================

export type SchedulingConflictEvaluation = {
  candidate: SchedulingCandidate;

  athletes: RosterAthlete[];

  conflicts: SchedulingConflict[];

  hardConflicts: SchedulingConflict[];

  softConflicts: SchedulingConflict[];

  athleteResults:
    AthleteSchedulingConflictResult[];

  summary: SchedulingConflictSummary;
};


// =========================================================
// GET CONFLICT DEFINITION
// =========================================================

export function getSchedulingConflictDefinition(
  type: SchedulingConflictType
) {
  const definition =
    SCHEDULING_CONFLICT_TYPES.find(
      (item) => item.value === type
    );

  if (!definition) {
    throw new Error(
      `Unsupported scheduling conflict type: ${type}`
    );
  }

  return definition;
}


// =========================================================
// FORMAT CONFLICT TYPE
// =========================================================

export function formatSchedulingConflictType(
  type: SchedulingConflictType
): string {
  return getSchedulingConflictDefinition(
    type
  ).label;
}


// =========================================================
// GET CONFLICT SEVERITY
// =========================================================

export function getSchedulingConflictSeverity(
  type: SchedulingConflictType
): SchedulingConflictSeverity {
  return getSchedulingConflictDefinition(
    type
  ).severity;
}


// =========================================================
// GET CONFLICT COLOR
// =========================================================

export function getSchedulingConflictColor(
  type: SchedulingConflictType
): string {
  return getSchedulingConflictDefinition(
    type
  ).color;
}


// =========================================================
// VALIDATE SCHEDULING DATE
// =========================================================

export function isValidSchedulingDate(
  value: string
): boolean {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < "0001-01-01"
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00.000Z`
  );

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}


// =========================================================
// VALIDATE SCHEDULING WINDOW
// =========================================================

export function isValidSchedulingWindow(
  window: SchedulingWindow
): boolean {
  return (
    isValidSchedulingDate(window.date) &&

    Number.isFinite(window.startMinute) &&

    Number.isFinite(window.endMinute) &&

    window.startMinute >= 0 &&

    window.endMinute <= 1440 &&

    window.endMinute >
      window.startMinute
  );
}


// =========================================================
// ASSERT VALID SCHEDULING WINDOW
// =========================================================

export function assertValidSchedulingWindow(
  window: SchedulingWindow
): void {
  if (!isValidSchedulingWindow(window)) {
    throw new Error(
      "Invalid scheduling window."
    );
  }
}


// =========================================================
// GET WINDOW DURATION
// =========================================================

export function getSchedulingWindowDuration(
  window: SchedulingWindow
): number {
  assertValidSchedulingWindow(window);

  return (
    window.endMinute -
    window.startMinute
  );
}


// =========================================================
// CHECK WINDOW OVERLAP
// =========================================================

export function doSchedulingWindowsOverlap(
  first: SchedulingWindow,
  second: SchedulingWindow
): boolean {
  assertValidSchedulingWindow(first);

  assertValidSchedulingWindow(second);

  if (first.date !== second.date) {
    return false;
  }

  return (
    first.startMinute <
      second.endMinute &&

    second.startMinute <
      first.endMinute
  );
}


// =========================================================
// GET WINDOW OVERLAP
// =========================================================

export function getSchedulingWindowOverlap(
  first: SchedulingWindow,
  second: SchedulingWindow
): SchedulingWindow | null {
  if (
    !doSchedulingWindowsOverlap(
      first,
      second
    )
  ) {
    return null;
  }

  return {
    date: first.date,

    startMinute: Math.max(
      first.startMinute,
      second.startMinute
    ),

    endMinute: Math.min(
      first.endMinute,
      second.endMinute
    ),
  };
}


// =========================================================
// GET OVERLAP DURATION
// =========================================================

export function getSchedulingOverlapMinutes(
  first: SchedulingWindow,
  second: SchedulingWindow
): number {
  const overlap =
    getSchedulingWindowOverlap(
      first,
      second
    );

  if (!overlap) {
    return 0;
  }

  return (
    overlap.endMinute -
    overlap.startMinute
  );
}


// =========================================================
// GET CONFLICT SOURCE WINDOW
// =========================================================

export function getSchedulingConflictSourceWindow(
  source: SchedulingConflictSource
): SchedulingWindow {
  const window: SchedulingWindow = {
    date: source.date,

    startMinute: source.isAllDay
      ? 0
      : source.startMinute,

    endMinute: source.isAllDay
      ? 1440
      : source.endMinute,
  };

  assertValidSchedulingWindow(window);

  return window;
}


// =========================================================
// BUILD CONFLICT MESSAGE
// =========================================================

export function getSchedulingConflictMessage(
  type: SchedulingConflictType,
  athlete: RosterAthlete,
  source: SchedulingConflictSource
): string {
  switch (type) {
    case "academic":
      return (
        `${athlete.displayName} has an ` +
        `overlapping class: ${source.title}.`
      );

    case "unavailable":
      return (
        `${athlete.displayName} is unavailable ` +
        `during this event: ${source.title}.`
      );

    case "scheduled_event":
      return (
        `${athlete.displayName} is already ` +
        `scheduled for ${source.title}.`
      );

    case "avoid":
      return (
        `${athlete.displayName} prefers to ` +
        `avoid this time: ${source.title}.`
      );
  }
}


// =========================================================
// CREATE CONFLICT
// =========================================================

export function createSchedulingConflict(
  input: CreateSchedulingConflictInput
): SchedulingConflict | null {
  const {
    type,
    athlete,
    source,
    candidateWindow,
  } = input;

  const sourceWindow =
    getSchedulingConflictSourceWindow(
      source
    );

  const overlap =
    getSchedulingWindowOverlap(
      candidateWindow,
      sourceWindow
    );

  if (!overlap) {
    return null;
  }

  const severity =
    getSchedulingConflictSeverity(type);

  return {
    id: JSON.stringify([
      type,
      athlete.id,
      source.id,
      source.date,
      sourceWindow.startMinute,
      sourceWindow.endMinute,
    ]),

    type,

    severity,

    athlete,

    teamAthleteId: athlete.id,

    source,

    candidateWindow,

    overlapStartMinute:
      overlap.startMinute,

    overlapEndMinute:
      overlap.endMinute,

    overlapMinutes:
      overlap.endMinute -
      overlap.startMinute,

    message:
      getSchedulingConflictMessage(
        type,
        athlete,
        source
      ),
  };
}


// =========================================================
// UNIQUE ATHLETES
// =========================================================

export function getUniqueSchedulingAthletes(
  athletes: readonly RosterAthlete[]
): RosterAthlete[] {
  const athletesById =
    new Map<string, RosterAthlete>();

  for (const athlete of athletes) {
    if (!athletesById.has(athlete.id)) {
      athletesById.set(
        athlete.id,
        athlete
      );
    }
  }

  return [...athletesById.values()].sort(
    (a, b) =>
      a.lastName.localeCompare(
        b.lastName
      ) ||

      a.firstName.localeCompare(
        b.firstName
      ) ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// SORT CONFLICTS
// =========================================================

export function sortSchedulingConflicts(
  conflicts: readonly SchedulingConflict[]
): SchedulingConflict[] {
  return [...conflicts].sort(
    (a, b) =>
      Number(b.severity === "hard") -
        Number(a.severity === "hard") ||

      a.athlete.lastName.localeCompare(
        b.athlete.lastName
      ) ||

      a.athlete.firstName.localeCompare(
        b.athlete.firstName
      ) ||

      a.source.date.localeCompare(
        b.source.date
      ) ||

      a.overlapStartMinute -
        b.overlapStartMinute ||

      a.type.localeCompare(b.type) ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// DEDUPLICATE CONFLICTS
// =========================================================

export function getUniqueSchedulingConflicts(
  conflicts: readonly SchedulingConflict[]
): SchedulingConflict[] {
  const conflictsById =
    new Map<string, SchedulingConflict>();

  for (const conflict of conflicts) {
    if (!conflictsById.has(conflict.id)) {
      conflictsById.set(
        conflict.id,
        conflict
      );
    }
  }

  return sortSchedulingConflicts(
    [...conflictsById.values()]
  );
}


// =========================================================
// FILTER HARD CONFLICTS
// =========================================================

export function getHardSchedulingConflicts(
  conflicts: readonly SchedulingConflict[]
): SchedulingConflict[] {
  return conflicts.filter(
    (conflict) =>
      conflict.severity === "hard"
  );
}


// =========================================================
// FILTER SOFT CONFLICTS
// =========================================================

export function getSoftSchedulingConflicts(
  conflicts: readonly SchedulingConflict[]
): SchedulingConflict[] {
  return conflicts.filter(
    (conflict) =>
      conflict.severity === "soft"
  );
}


// =========================================================
// GROUP CONFLICTS BY ATHLETE
// =========================================================

export function groupSchedulingConflictsByAthlete(
  conflicts: readonly SchedulingConflict[]
): Map<string, SchedulingConflict[]> {
  const grouped =
    new Map<string, SchedulingConflict[]>();

  for (
    const conflict of
    getUniqueSchedulingConflicts(conflicts)
  ) {
    const existing =
      grouped.get(
        conflict.teamAthleteId
      ) ?? [];

    existing.push(conflict);

    grouped.set(
      conflict.teamAthleteId,
      existing
    );
  }

  return grouped;
}


// =========================================================
// GROUP CONFLICTS BY TYPE
// =========================================================

export function groupSchedulingConflictsByType(
  conflicts: readonly SchedulingConflict[]
): Map<
  SchedulingConflictType,
  SchedulingConflict[]
> {
  const grouped = new Map<
    SchedulingConflictType,
    SchedulingConflict[]
  >();

  for (
    const conflict of
    getUniqueSchedulingConflicts(conflicts)
  ) {
    const existing =
      grouped.get(conflict.type) ?? [];

    existing.push(conflict);

    grouped.set(
      conflict.type,
      existing
    );
  }

  return grouped;
}


// =========================================================
// BUILD ATHLETE CONFLICT RESULTS
// =========================================================

export function getAthleteSchedulingConflictResults(
  athletes: readonly RosterAthlete[],
  conflicts: readonly SchedulingConflict[]
): AthleteSchedulingConflictResult[] {
  const uniqueAthletes =
    getUniqueSchedulingAthletes(
      athletes
    );

  const conflictsByAthlete =
    groupSchedulingConflictsByAthlete(
      conflicts
    );

  return uniqueAthletes.map(
    (athlete) => {
      const athleteConflicts =
        conflictsByAthlete.get(
          athlete.id
        ) ?? [];

      const hardConflicts =
        getHardSchedulingConflicts(
          athleteConflicts
        );

      const softConflicts =
        getSoftSchedulingConflicts(
          athleteConflicts
        );

      return {
        athlete,

        conflicts: athleteConflicts,

        hardConflicts,

        softConflicts,

        hasHardConflict:
          hardConflicts.length > 0,

        hasSoftConflict:
          softConflicts.length > 0,

        hasConflict:
          athleteConflicts.length > 0,

        isUnblocked:
          hardConflicts.length === 0,
      };
    }
  );
}


// =========================================================
// BUILD CONFLICT SUMMARY
// =========================================================

export function getSchedulingConflictSummary(
  athletes: readonly RosterAthlete[],
  conflicts: readonly SchedulingConflict[]
): SchedulingConflictSummary {
  const uniqueAthletes =
    getUniqueSchedulingAthletes(
      athletes
    );

  const athleteIds = new Set(
    uniqueAthletes.map(
      (athlete) => athlete.id
    )
  );

  const uniqueConflicts =
    getUniqueSchedulingConflicts(
      conflicts.filter(
        (conflict) =>
          athleteIds.has(
            conflict.teamAthleteId
          )
      )
    );

  const hardConflicts =
    getHardSchedulingConflicts(
      uniqueConflicts
    );

  const softConflicts =
    getSoftSchedulingConflicts(
      uniqueConflicts
    );

  const affectedAthleteIds = new Set(
    uniqueConflicts.map(
      (conflict) =>
        conflict.teamAthleteId
    )
  );

  const hardConflictAthleteIds = new Set(
    hardConflicts.map(
      (conflict) =>
        conflict.teamAthleteId
    )
  );

  const softConflictAthleteIds = new Set(
    softConflicts.map(
      (conflict) =>
        conflict.teamAthleteId
    )
  );

  const totalAthletes =
    uniqueAthletes.length;

  const unblockedAthleteCount =
    totalAthletes -
    hardConflictAthleteIds.size;

  const hasParticipants =
    totalAthletes > 0;

  return {
    totalAthletes,

    totalConflicts:
      uniqueConflicts.length,

    totalHardConflicts:
      hardConflicts.length,

    totalSoftConflicts:
      softConflicts.length,

    academicConflictCount:
      uniqueConflicts.filter(
        (conflict) =>
          conflict.type === "academic"
      ).length,

    unavailableConflictCount:
      uniqueConflicts.filter(
        (conflict) =>
          conflict.type === "unavailable"
      ).length,

    scheduledEventConflictCount:
      uniqueConflicts.filter(
        (conflict) =>
          conflict.type === "scheduled_event"
      ).length,

    avoidConflictCount:
      uniqueConflicts.filter(
        (conflict) =>
          conflict.type === "avoid"
      ).length,

    affectedAthleteCount:
      affectedAthleteIds.size,

    hardConflictAthleteCount:
      hardConflictAthleteIds.size,

    softConflictAthleteCount:
      softConflictAthleteIds.size,

    unblockedAthleteCount,

    availabilityPercentage:
      hasParticipants
        ? (
            unblockedAthleteCount /
            totalAthletes
          ) * 100
        : 0,

    conflictPercentage:
      hasParticipants
        ? (
            hardConflictAthleteIds.size /
            totalAthletes
          ) * 100
        : 0,

    hasParticipants,

    hasConflicts:
      uniqueConflicts.length > 0,

    hasHardConflicts:
      hardConflicts.length > 0,

    hasSoftConflicts:
      softConflicts.length > 0,

    isConflictFree:
      hasParticipants &&
      uniqueConflicts.length === 0,

    isFullyUnblocked:
      hasParticipants &&
      hardConflicts.length === 0,
  };
}


// =========================================================
// BUILD COMPLETE EVALUATION
// =========================================================

export function buildSchedulingConflictEvaluation(
  candidate: SchedulingCandidate,
  athletes: readonly RosterAthlete[],
  conflicts: readonly SchedulingConflict[]
): SchedulingConflictEvaluation {
  assertValidSchedulingWindow(
    candidate
  );

  const uniqueAthletes =
    getUniqueSchedulingAthletes(
      athletes.filter(
        (athlete) =>
          athlete.teamId ===
            candidate.teamId &&

          athlete.organizationId ===
            candidate.organizationId
      )
    );

  const athleteIds = new Set(
    uniqueAthletes.map(
      (athlete) => athlete.id
    )
  );

  const uniqueConflicts =
    getUniqueSchedulingConflicts(
      conflicts.filter(
        (conflict) =>
          athleteIds.has(
            conflict.teamAthleteId
          ) &&

          conflict.candidateWindow.date ===
            candidate.date &&

          conflict.candidateWindow.startMinute ===
            candidate.startMinute &&

          conflict.candidateWindow.endMinute ===
            candidate.endMinute
      )
    );

  return {
    candidate,

    athletes: uniqueAthletes,

    conflicts: uniqueConflicts,

    hardConflicts:
      getHardSchedulingConflicts(
        uniqueConflicts
      ),

    softConflicts:
      getSoftSchedulingConflicts(
        uniqueConflicts
      ),

    athleteResults:
      getAthleteSchedulingConflictResults(
        uniqueAthletes,
        uniqueConflicts
      ),

    summary:
      getSchedulingConflictSummary(
        uniqueAthletes,
        uniqueConflicts
      ),
  };
}