import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import {
  getAthleteCommitmentEvents,
  type AthleteCommitmentEvent,
} from "./athlete-commitment-calendar";

import type {
  CalendarWeek,
} from "./weekly-calendar";

import {
  assertValidSchedulingWindow,
  createSchedulingConflict,
  getSchedulingWindowOverlap,
  getUniqueSchedulingAthletes,
  getUniqueSchedulingConflicts,
  getHardSchedulingConflicts,
  getSoftSchedulingConflicts,
  type SchedulingWindow,
  type SchedulingConflict,
  type SchedulingConflictType,
  type SchedulingConflictSource,
} from "./scheduling-conflicts";


// =========================================================
// TYPES
// =========================================================

export type SchedulingCommitmentIndexInput = {
  teamId: string;

  organizationId: string;

  athletes: readonly RosterAthlete[];

  meetings: readonly ClassCalendarMeeting[];

  availability: readonly AthleteAvailability[];

  week: CalendarWeek;
};


export type IndexedAthleteCommitments = {
  athlete: RosterAthlete;

  events: AthleteCommitmentEvent[];

  eventsByDate:
    Map<string, AthleteCommitmentEvent[]>;
};


export type SchedulingCommitmentIndex = {
  teamId: string;

  organizationId: string;

  week: CalendarWeek;

  athletes: RosterAthlete[];

  commitmentsByAthlete:
    Map<string, IndexedAthleteCommitments>;
};


export type SchedulingPreferenceMatch = {
  athlete: RosterAthlete;

  source: SchedulingConflictSource;

  priority: number;

  overlapMinutes: number;
};


export type AthleteCommitmentConflictEvaluation = {
  athlete: RosterAthlete;

  conflicts: SchedulingConflict[];

  hardConflicts: SchedulingConflict[];

  softConflicts: SchedulingConflict[];

  academicConflicts: SchedulingConflict[];

  unavailableConflicts: SchedulingConflict[];

  avoidConflicts: SchedulingConflict[];

  preferredMatches: SchedulingPreferenceMatch[];

  hasAcademicConflict: boolean;

  hasUnavailableConflict: boolean;

  hasAvoidConflict: boolean;

  hasPreferredTime: boolean;

  hasHardConflict: boolean;

  isUnblocked: boolean;

  preferredPriority: number;

  avoidPriority: number;

  preferenceScore: number;
};


export type SchedulingCommitmentEvaluation = {
  window: SchedulingWindow;

  athletes: RosterAthlete[];

  athleteResults:
    AthleteCommitmentConflictEvaluation[];

  conflicts: SchedulingConflict[];

  hardConflicts: SchedulingConflict[];

  softConflicts: SchedulingConflict[];

  preferredMatches:
    SchedulingPreferenceMatch[];

  totalAthletes: number;

  blockedAthleteCount: number;

  unblockedAthleteCount: number;

  academicConflictAthleteCount: number;

  unavailableConflictAthleteCount: number;

  avoidConflictAthleteCount: number;

  preferredAthleteCount: number;

  availabilityPercentage: number;

  preferenceScore: number;

  hasParticipants: boolean;

  isFullyUnblocked: boolean;
};


// =========================================================
// GROUP CLASS MEETINGS BY ATHLETE
// =========================================================

function groupMeetingsByAthlete(
  meetings: readonly ClassCalendarMeeting[]
): Map<string, ClassCalendarMeeting[]> {
  const grouped =
    new Map<string, ClassCalendarMeeting[]>();

  for (const meeting of meetings) {
    const existing =
      grouped.get(
        meeting.teamAthleteId
      ) ?? [];

    existing.push(meeting);

    grouped.set(
      meeting.teamAthleteId,
      existing
    );
  }

  return grouped;
}


// =========================================================
// GROUP AVAILABILITY BY ATHLETE
// =========================================================

function groupAvailabilityByAthlete(
  availability: readonly AthleteAvailability[]
): Map<string, AthleteAvailability[]> {
  const grouped =
    new Map<string, AthleteAvailability[]>();

  for (const rule of availability) {
    if (!rule.isActive) {
      continue;
    }

    const existing =
      grouped.get(
        rule.teamAthleteId
      ) ?? [];

    existing.push(rule);

    grouped.set(
      rule.teamAthleteId,
      existing
    );
  }

  return grouped;
}


// =========================================================
// GROUP COMMITMENT EVENTS BY DATE
// =========================================================

function groupCommitmentsByDate(
  events: readonly AthleteCommitmentEvent[]
): Map<string, AthleteCommitmentEvent[]> {
  const grouped =
    new Map<string, AthleteCommitmentEvent[]>();

  for (const event of events) {
    const existing =
      grouped.get(event.date) ?? [];

    existing.push(event);

    grouped.set(
      event.date,
      existing
    );
  }

  for (const dateEvents of grouped.values()) {
    dateEvents.sort(
      (a, b) =>
        a.startMinute - b.startMinute ||
        a.endMinute - b.endMinute ||
        a.id.localeCompare(b.id)
    );
  }

  return grouped;
}


// =========================================================
// BUILD COMMITMENT INDEX
// =========================================================

export function buildSchedulingCommitmentIndex(
  input: SchedulingCommitmentIndexInput
): SchedulingCommitmentIndex {
  const {
    teamId,
    organizationId,
    week,
  } = input;

  const athletes =
    getUniqueSchedulingAthletes(
      input.athletes.filter(
        (athlete) =>
          athlete.teamId === teamId &&
          athlete.organizationId === organizationId
      )
    );

  const athleteIds = new Set(
    athletes.map(
      (athlete) => athlete.id
    )
  );

  const meetingsByAthlete =
    groupMeetingsByAthlete(
      input.meetings.filter(
        (meeting) =>
          athleteIds.has(
            meeting.teamAthleteId
          )
      )
    );

  const availabilityByAthlete =
    groupAvailabilityByAthlete(
      input.availability.filter(
        (rule) =>
          rule.teamId === teamId &&

          rule.organizationId ===
            organizationId &&

          athleteIds.has(
            rule.teamAthleteId
          ) &&

          rule.isActive
      )
    );

  const commitmentsByAthlete =
    new Map<
      string,
      IndexedAthleteCommitments
    >();

  for (const athlete of athletes) {
    const meetings =
      meetingsByAthlete.get(
        athlete.id
      ) ?? [];

    const availability =
      availabilityByAthlete.get(
        athlete.id
      ) ?? [];

    const events =
      getAthleteCommitmentEvents(
        meetings,
        availability,
        week
      );

    commitmentsByAthlete.set(
      athlete.id,
      {
        athlete,

        events,

        eventsByDate:
          groupCommitmentsByDate(events),
      }
    );
  }

  return {
    teamId,

    organizationId,

    week,

    athletes,

    commitmentsByAthlete,
  };
}


// =========================================================
// CONVERT COMMITMENT TO CONFLICT SOURCE
// =========================================================

export function getCommitmentConflictSource(
  event: AthleteCommitmentEvent
): SchedulingConflictSource {
  return {
    id: event.id,

    title: event.title,

    date: event.date,

    startMinute: event.isAllDay
      ? 0
      : event.startMinute,

    endMinute: event.isAllDay
      ? 1440
      : event.endMinute,

    location: event.location ?? null,

    isAllDay: event.isAllDay,

    priority: event.priority ?? null,
  };
}


// =========================================================
// GET COMMITMENT CONFLICT TYPE
// =========================================================

export function getCommitmentConflictType(
  event: AthleteCommitmentEvent
): SchedulingConflictType | null {
  switch (event.category) {
    case "academic":
      return "academic";

    case "unavailable":
      return "unavailable";

    case "avoid":
      return "avoid";

    case "preferred":
      return null;

    default:
      return null;
  }
}


// =========================================================
// GET COMMITMENT WINDOW
// =========================================================

export function getSchedulingCommitmentWindow(
  event: AthleteCommitmentEvent
): SchedulingWindow {
  return {
    date: event.date,

    startMinute: event.isAllDay
      ? 0
      : event.startMinute,

    endMinute: event.isAllDay
      ? 1440
      : event.endMinute,
  };
}


// =========================================================
// DETECT INDIVIDUAL COMMITMENT CONFLICT
// =========================================================

export function detectSchedulingCommitmentConflict(
  athlete: RosterAthlete,
  event: AthleteCommitmentEvent,
  window: SchedulingWindow
): SchedulingConflict | null {
  const type =
    getCommitmentConflictType(event);

  if (!type) {
    return null;
  }

  return createSchedulingConflict({
    type,

    athlete,

    source:
      getCommitmentConflictSource(event),

    candidateWindow: window,
  });
}


// =========================================================
// DETECT PREFERRED TIME MATCH
// =========================================================

export function detectSchedulingPreferenceMatch(
  athlete: RosterAthlete,
  event: AthleteCommitmentEvent,
  window: SchedulingWindow
): SchedulingPreferenceMatch | null {
  if (event.category !== "preferred") {
    return null;
  }

  const commitmentWindow =
    getSchedulingCommitmentWindow(
      event
    );

  const overlap =
    getSchedulingWindowOverlap(
      window,
      commitmentWindow
    );

  if (!overlap) {
    return null;
  }

  return {
    athlete,

    source:
      getCommitmentConflictSource(event),

    priority:
      event.priority ?? 1,

    overlapMinutes:
      overlap.endMinute -
      overlap.startMinute,
  };
}


// =========================================================
// GET UNIQUE PREFERENCE MATCHES
// =========================================================

function getUniquePreferenceMatches(
  matches: readonly SchedulingPreferenceMatch[]
): SchedulingPreferenceMatch[] {
  const uniqueMatches =
    new Map<string, SchedulingPreferenceMatch>();

  for (const match of matches) {
    const key = JSON.stringify([
      match.athlete.id,
      match.source.id,
      match.source.date,
      match.source.startMinute,
      match.source.endMinute,
    ]);

    if (!uniqueMatches.has(key)) {
      uniqueMatches.set(
        key,
        match
      );
    }
  }

  return [...uniqueMatches.values()];
}


// =========================================================
// EVALUATE INDIVIDUAL ATHLETE COMMITMENTS
// =========================================================

export function evaluateAthleteSchedulingCommitments(
  indexedCommitments: IndexedAthleteCommitments,
  window: SchedulingWindow
): AthleteCommitmentConflictEvaluation {
  assertValidSchedulingWindow(window);

  const {
    athlete,
    eventsByDate,
  } = indexedCommitments;

  const events =
    eventsByDate.get(
      window.date
    ) ?? [];

  const detectedConflicts:
    SchedulingConflict[] = [];

  const detectedPreferredMatches:
    SchedulingPreferenceMatch[] = [];

  for (const event of events) {
    if (event.category === "preferred") {
      const preferredMatch =
        detectSchedulingPreferenceMatch(
          athlete,
          event,
          window
        );

      if (preferredMatch) {
        detectedPreferredMatches.push(
          preferredMatch
        );
      }

      continue;
    }

    const conflict =
      detectSchedulingCommitmentConflict(
        athlete,
        event,
        window
      );

    if (conflict) {
      detectedConflicts.push(conflict);
    }
  }

  const conflicts =
    getUniqueSchedulingConflicts(
      detectedConflicts
    );

  const preferredMatches =
    getUniquePreferenceMatches(
      detectedPreferredMatches
    );

  const hardConflicts =
    getHardSchedulingConflicts(
      conflicts
    );

  const softConflicts =
    getSoftSchedulingConflicts(
      conflicts
    );

  const academicConflicts =
    conflicts.filter(
      (conflict) =>
        conflict.type === "academic"
    );

  const unavailableConflicts =
    conflicts.filter(
      (conflict) =>
        conflict.type === "unavailable"
    );

  const avoidConflicts =
    conflicts.filter(
      (conflict) =>
        conflict.type === "avoid"
    );

  const hasHardConflict =
    hardConflicts.length > 0;

  const preferredPriority =
    Math.max(
      0,
      ...preferredMatches.map(
        (match) => match.priority
      )
    );

  const avoidPriority =
    Math.max(
      0,
      ...avoidConflicts.map(
        (conflict) =>
          conflict.source.priority ?? 1
      )
    );

  const preferenceScore =
    hasHardConflict
      ? 0
      : preferredPriority - avoidPriority;

  return {
    athlete,

    conflicts,

    hardConflicts,

    softConflicts,

    academicConflicts,

    unavailableConflicts,

    avoidConflicts,

    preferredMatches,

    hasAcademicConflict:
      academicConflicts.length > 0,

    hasUnavailableConflict:
      unavailableConflicts.length > 0,

    hasAvoidConflict:
      avoidConflicts.length > 0,

    hasPreferredTime:
      preferredMatches.length > 0,

    hasHardConflict,

    isUnblocked:
      !hasHardConflict,

    preferredPriority,

    avoidPriority,

    preferenceScore,
  };
}


// =========================================================
// EVALUATE GROUP COMMITMENTS
// =========================================================

export function evaluateSchedulingCommitments(
  index: SchedulingCommitmentIndex,
  window: SchedulingWindow,
  teamAthleteIds?: readonly string[]
): SchedulingCommitmentEvaluation {
  assertValidSchedulingWindow(window);

  const isWithinIndexedWeek =
    index.week.days.some(
      (day) =>
        day.date === window.date
    );

  if (!isWithinIndexedWeek) {
    throw new Error(
      "The scheduling window is outside " +
      "the indexed calendar week."
    );
  }

  const selectedAthleteIds =
    teamAthleteIds === undefined
      ? new Set(
          index.athletes.map(
            (athlete) => athlete.id
          )
        )
      : new Set(teamAthleteIds);

  for (const athleteId of selectedAthleteIds) {
    if (
      !index.commitmentsByAthlete.has(
        athleteId
      )
    ) {
      throw new Error(
        `Athlete is missing from the commitment index: ${athleteId}`
      );
    }
  }

  const athletes =
    index.athletes.filter(
      (athlete) =>
        selectedAthleteIds.has(
          athlete.id
        )
    );

  const athleteResults:
    AthleteCommitmentConflictEvaluation[] = [];

  for (const athlete of athletes) {
    const indexedCommitments =
      index.commitmentsByAthlete.get(
        athlete.id
      );

    if (!indexedCommitments) {
      throw new Error(
        `Missing athlete commitments: ${athlete.id}`
      );
    }

    athleteResults.push(
      evaluateAthleteSchedulingCommitments(
        indexedCommitments,
        window
      )
    );
  }

  const conflicts =
    getUniqueSchedulingConflicts(
      athleteResults.flatMap(
        (result) => result.conflicts
      )
    );

  const hardConflicts =
    getHardSchedulingConflicts(
      conflicts
    );

  const softConflicts =
    getSoftSchedulingConflicts(
      conflicts
    );

  const preferredMatches =
    getUniquePreferenceMatches(
      athleteResults.flatMap(
        (result) =>
          result.preferredMatches
      )
    );

  const blockedAthleteCount =
    athleteResults.filter(
      (result) =>
        result.hasHardConflict
    ).length;

  const unblockedAthleteCount =
    athleteResults.filter(
      (result) =>
        result.isUnblocked
    ).length;

  const totalAthletes =
    athletes.length;

  const hasParticipants =
    totalAthletes > 0;

  return {
    window,

    athletes,

    athleteResults,

    conflicts,

    hardConflicts,

    softConflicts,

    preferredMatches,

    totalAthletes,

    blockedAthleteCount,

    unblockedAthleteCount,

    academicConflictAthleteCount:
      athleteResults.filter(
        (result) =>
          result.hasAcademicConflict
      ).length,

    unavailableConflictAthleteCount:
      athleteResults.filter(
        (result) =>
          result.hasUnavailableConflict
      ).length,

    avoidConflictAthleteCount:
      athleteResults.filter(
        (result) =>
          result.hasAvoidConflict
      ).length,

    preferredAthleteCount:
      athleteResults.filter(
        (result) =>
          result.hasPreferredTime
      ).length,

    availabilityPercentage:
      hasParticipants
        ? (
            unblockedAthleteCount /
            totalAthletes
          ) * 100
        : 0,

    preferenceScore:
      athleteResults.reduce(
        (total, result) =>
          total + result.preferenceScore,
        0
      ),

    hasParticipants,

    isFullyUnblocked:
      hasParticipants &&
      blockedAthleteCount === 0,
  };
}