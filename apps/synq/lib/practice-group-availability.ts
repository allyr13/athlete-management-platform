import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  getUniquePracticeGroupAthletes,
  sortPracticeGroupAthletes,
  type ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  getAthleteCommitmentEvents,
  type AthleteCommitmentEvent,
} from "./athlete-commitment-calendar";

import type {
  CalendarWeek,
} from "./weekly-calendar";


// =========================================================
// CONSTANTS
// =========================================================

export const DEFAULT_GROUP_AVAILABILITY_START_MINUTE =
  7 * 60;

export const DEFAULT_GROUP_AVAILABILITY_END_MINUTE =
  19 * 60;

export const DEFAULT_GROUP_AVAILABILITY_INTERVAL =
  30;

export const DEFAULT_GROUP_PRACTICE_DURATION =
  60;

export const DEFAULT_GROUP_REQUIRED_ATTENDANCE =
  100;

const MINUTES_PER_DAY = 1440;


// =========================================================
// INPUT TYPES
// =========================================================

export type PracticeGroupAvailabilityInput = {
  groups: readonly ResolvedPracticeGroup[];

  meetings: readonly ClassCalendarMeeting[];

  availability: readonly AthleteAvailability[];

  week: CalendarWeek;
};

export type PracticeGroupParticipantOptions = {
  activeGroupsOnly?: boolean;
};

export type PracticeGroupAvailabilityWindow = {
  date: string;

  startMinute: number;

  endMinute: number;
};

export type PracticeGroupAvailabilitySearchOptions = {
  startMinute?: number;

  endMinute?: number;

  intervalMinutes?: number;

  durationMinutes?: number;

  requiredAttendancePercentage?: number;

  daysOfWeek?: readonly number[];

  includeOutsideTerm?: boolean;
};


// =========================================================
// ATHLETE COMMITMENT TYPES
// =========================================================

export type PracticeGroupAthleteCommitments = {
  athlete: RosterAthlete;

  events: AthleteCommitmentEvent[];

  eventsByDate: Map<
    string,
    AthleteCommitmentEvent[]
  >;
};

export type PracticeGroupCommitmentIndex = {
  groupIds: string[];

  athletes: RosterAthlete[];

  athleteCount: number;

  week: CalendarWeek;

  commitmentsByAthlete: Map<
    string,
    PracticeGroupAthleteCommitments
  >;
};


// =========================================================
// ATHLETE AVAILABILITY RESULT
// =========================================================

export type PracticeGroupAthleteAvailabilityResult = {
  athlete: RosterAthlete;

  isBlocked: boolean;

  isUnblocked: boolean;

  hasAcademicConflict: boolean;

  hasUnavailableConflict: boolean;

  hasPreferredTime: boolean;

  hasAvoidTime: boolean;

  preferredPriority: number;

  avoidPriority: number;

  hardConflicts: AthleteCommitmentEvent[];

  academicConflicts: AthleteCommitmentEvent[];

  unavailableConflicts: AthleteCommitmentEvent[];

  preferredCommitments: AthleteCommitmentEvent[];

  avoidCommitments: AthleteCommitmentEvent[];
};


// =========================================================
// GROUP AVAILABILITY RESULT
// =========================================================

export type PracticeGroupAvailabilityResult =
  PracticeGroupAvailabilityWindow & {
    durationMinutes: number;

    totalAthletes: number;

    blockedAthleteCount: number;

    unblockedAthleteCount: number;

    academicConflictCount: number;

    unavailableConflictCount: number;

    preferredAthleteCount: number;

    avoidAthleteCount: number;

    availabilityPercentage: number;

    conflictPercentage: number;

    isFullyUnblocked: boolean;

    hasParticipants: boolean;

    preferenceScore: number;

    athleteResults:
      PracticeGroupAthleteAvailabilityResult[];

    blockedAthletes:
      PracticeGroupAthleteAvailabilityResult[];

    unblockedAthletes:
      PracticeGroupAthleteAvailabilityResult[];
  };


// =========================================================
// POTENTIAL PRACTICE WINDOW
// =========================================================

export type PracticeGroupCandidateWindow =
  PracticeGroupAvailabilityResult & {
    requiredAttendancePercentage: number;

    requiredAthleteCount: number;

    meetsAttendanceRequirement: boolean;
  };


// =========================================================
// WEEKLY AVAILABILITY SUMMARY
// =========================================================

export type PracticeGroupWeeklyAvailabilitySummary = {
  totalAthletes: number;

  totalWindows: number;

  fullyUnblockedWindows: number;

  qualifyingWindows: number;

  nonqualifyingWindows: number;

  averageAvailabilityPercentage: number;

  bestAvailabilityPercentage: number;

  bestWindow:
    PracticeGroupCandidateWindow | null;
};


// =========================================================
// VALIDATION UTILITIES
// =========================================================

function assertValidMinute(
  minute: number,
  label: string
): void {

  if (
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > MINUTES_PER_DAY
  ) {
    throw new RangeError(
      `${label} must be an integer between 0 and 1440.`
    );
  }
}

function assertValidWindow(
  window: PracticeGroupAvailabilityWindow
): void {

  assertValidMinute(
    window.startMinute,
    "Start minute"
  );

  assertValidMinute(
    window.endMinute,
    "End minute"
  );

  if (
    window.endMinute <=
    window.startMinute
  ) {
    throw new RangeError(
      "The availability window must end after it starts."
    );
  }
}

function assertValidAttendancePercentage(
  percentage: number
): void {

  if (
    !Number.isFinite(percentage) ||
    percentage <= 0 ||
    percentage > 100
  ) {
    throw new RangeError(
      "Required attendance must be greater than 0 and no more than 100."
    );
  }
}


// =========================================================
// PARTICIPANT RESOLUTION
// =========================================================

export function getPracticeGroupParticipants(
  groups: readonly ResolvedPracticeGroup[],
  options: PracticeGroupParticipantOptions = {}
): RosterAthlete[] {

  const {
    activeGroupsOnly = true,
  } = options;

  const firstGroup = groups[0];

  if (
    firstGroup &&
    groups.some(
      (group) =>
        group.teamId !== firstGroup.teamId ||
        group.organizationId !==
          firstGroup.organizationId
    )
  ) {
    throw new Error(
      "Practice groups must belong to the same team and organization."
    );
  }

  const selectedGroups = groups.filter(
    (group) =>
      !activeGroupsOnly ||
      group.isActive
  );

  const athletes = selectedGroups.flatMap(
    (group) => group.athletes
  );

  return sortPracticeGroupAthletes(
    getUniquePracticeGroupAthletes(
      athletes
    )
  );
}


// =========================================================
// GROUP MEETINGS BY ATHLETE
// =========================================================

function groupMeetingsByAthlete(
  meetings: readonly ClassCalendarMeeting[]
): Map<string, ClassCalendarMeeting[]> {

  const result = new Map<
    string,
    ClassCalendarMeeting[]
  >();

  for (const meeting of meetings) {

    const existing =
      result.get(meeting.teamAthleteId);

    if (existing) {
      existing.push(meeting);
    } else {
      result.set(
        meeting.teamAthleteId,
        [meeting]
      );
    }
  }

  return result;
}


// =========================================================
// GROUP AVAILABILITY RULES BY ATHLETE
// =========================================================

function groupAvailabilityByAthlete(
  availability: readonly AthleteAvailability[]
): Map<string, AthleteAvailability[]> {

  const result = new Map<
    string,
    AthleteAvailability[]
  >();

  for (const rule of availability) {

    if (!rule.isActive) {
      continue;
    }

    const existing =
      result.get(rule.teamAthleteId);

    if (existing) {
      existing.push(rule);
    } else {
      result.set(
        rule.teamAthleteId,
        [rule]
      );
    }
  }

  return result;
}


// =========================================================
// GROUP COMMITMENT EVENTS BY DATE
// =========================================================

function groupEventsByDate(
  events: readonly AthleteCommitmentEvent[]
): Map<string, AthleteCommitmentEvent[]> {

  const result = new Map<
    string,
    AthleteCommitmentEvent[]
  >();

  for (const event of events) {

    const existing =
      result.get(event.date);

    if (existing) {
      existing.push(event);
    } else {
      result.set(
        event.date,
        [event]
      );
    }
  }

  return result;
}


// =========================================================
// BUILD GROUP COMMITMENT INDEX
// =========================================================

export function buildPracticeGroupCommitmentIndex(
  input: PracticeGroupAvailabilityInput,
  options: PracticeGroupParticipantOptions = {}
): PracticeGroupCommitmentIndex {

  const {
    groups,
    meetings,
    availability,
    week,
  } = input;

  const {
    activeGroupsOnly = true,
  } = options;

  const selectedGroups = groups.filter(
    (group) =>
      !activeGroupsOnly ||
      group.isActive
  );

  const athletes =
    getPracticeGroupParticipants(
      groups,
      options
    );

  const meetingsByAthlete =
    groupMeetingsByAthlete(meetings);

  const availabilityByAthlete =
    groupAvailabilityByAthlete(
      availability
    );

  const commitmentsByAthlete =
    new Map<
      string,
      PracticeGroupAthleteCommitments
    >();


  // =======================================================
  // RESOLVE EACH ATHLETE'S WEEKLY COMMITMENTS
  // =======================================================

  for (const athlete of athletes) {

    const athleteMeetings =
      meetingsByAthlete.get(
        athlete.id
      ) ?? [];

    const athleteAvailability =
      availabilityByAthlete.get(
        athlete.id
      ) ?? [];

    const events =
      getAthleteCommitmentEvents(
        athleteMeetings,
        athleteAvailability,
        week
      );

    commitmentsByAthlete.set(
      athlete.id,
      {
        athlete,

        events,

        eventsByDate:
          groupEventsByDate(events),
      }
    );
  }

  return {
    groupIds: [
      ...new Set(
        selectedGroups.map(
          (group) => group.id
        )
      ),
    ],

    athletes,

    athleteCount: athletes.length,

    week,

    commitmentsByAthlete,
  };
}


// =========================================================
// INTERVAL OVERLAP
// =========================================================

export function doesPracticeGroupWindowOverlapEvent(
  window: PracticeGroupAvailabilityWindow,
  event: AthleteCommitmentEvent
): boolean {

  if (window.date !== event.date) {
    return false;
  }

  if (event.isAllDay) {
    return true;
  }

  return (
    window.startMinute <
      event.endMinute &&
    window.endMinute >
      event.startMinute
  );
}


// =========================================================
// MAXIMUM COMMITMENT PRIORITY
// =========================================================

function getMaximumCommitmentPriority(
  events: readonly AthleteCommitmentEvent[]
): number {

  return events.reduce(
    (maximum, event) =>
      Math.max(
        maximum,
        event.priority ?? 1
      ),
    0
  );
}


// =========================================================
// EVALUATE INDIVIDUAL ATHLETE
// =========================================================

export function evaluatePracticeGroupAthleteAvailability(
  athleteCommitments:
    PracticeGroupAthleteCommitments,

  window:
    PracticeGroupAvailabilityWindow
): PracticeGroupAthleteAvailabilityResult {

  assertValidWindow(window);

  const {
    athlete,
    eventsByDate,
  } = athleteCommitments;

  const dateEvents =
    eventsByDate.get(
      window.date
    ) ?? [];

  const overlappingEvents =
    dateEvents.filter(
      (event) =>
        doesPracticeGroupWindowOverlapEvent(
          window,
          event
        )
    );


  // =======================================================
  // CLASSIFY OVERLAPPING COMMITMENTS
  // =======================================================

  const hardConflicts =
    overlappingEvents.filter(
      (event) =>
        event.isHardConstraint
    );

  const academicConflicts =
    hardConflicts.filter(
      (event) =>
        event.category === "academic"
    );

  const unavailableConflicts =
    hardConflicts.filter(
      (event) =>
        event.category === "unavailable"
    );

  const preferredCommitments =
    overlappingEvents.filter(
      (event) =>
        event.category === "preferred"
    );

  const avoidCommitments =
    overlappingEvents.filter(
      (event) =>
        event.category === "avoid"
    );

  const isBlocked =
    hardConflicts.length > 0;


  // =======================================================
  // RETURN ATHLETE RESULT
  // =======================================================

  return {
    athlete,

    isBlocked,

    isUnblocked: !isBlocked,

    hasAcademicConflict:
      academicConflicts.length > 0,

    hasUnavailableConflict:
      unavailableConflicts.length > 0,

    hasPreferredTime:
      preferredCommitments.length > 0,

    hasAvoidTime:
      avoidCommitments.length > 0,

    preferredPriority:
      getMaximumCommitmentPriority(
        preferredCommitments
      ),

    avoidPriority:
      getMaximumCommitmentPriority(
        avoidCommitments
      ),

    hardConflicts,

    academicConflicts,

    unavailableConflicts,

    preferredCommitments,

    avoidCommitments,
  };
}


// =========================================================
// EVALUATE COMPLETE PRACTICE GROUP
// =========================================================

export function evaluatePracticeGroupAvailability(
  index: PracticeGroupCommitmentIndex,

  window: PracticeGroupAvailabilityWindow
): PracticeGroupAvailabilityResult {

  assertValidWindow(window);

  const dateExists =
    index.week.days.some(
      (day) =>
        day.date === window.date
    );

  if (!dateExists) {
    throw new RangeError(
      "The requested date is outside the indexed calendar week."
    );
  }


  // =======================================================
  // EVALUATE ALL PARTICIPANTS
  // =======================================================

  const athleteResults =
    index.athletes.map(
      (athlete) => {

        const commitments =
          index.commitmentsByAthlete.get(
            athlete.id
          );

        if (!commitments) {
          throw new Error(
            `Missing commitment index for athlete ${athlete.id}.`
          );
        }

        return evaluatePracticeGroupAthleteAvailability(
          commitments,
          window
        );
      }
    );

  const blockedAthletes =
    athleteResults.filter(
      (result) =>
        result.isBlocked
    );

  const unblockedAthletes =
    athleteResults.filter(
      (result) =>
        result.isUnblocked
    );


  // =======================================================
  // CONFLICT COUNTS
  // =======================================================

  const totalAthletes =
    athleteResults.length;

  const blockedAthleteCount =
    blockedAthletes.length;

  const unblockedAthleteCount =
    unblockedAthletes.length;

  const academicConflictCount =
    athleteResults.filter(
      (result) =>
        result.hasAcademicConflict
    ).length;

  const unavailableConflictCount =
    athleteResults.filter(
      (result) =>
        result.hasUnavailableConflict
    ).length;


  // =======================================================
  // SOFT PREFERENCES
  // =======================================================

  const preferredAthleteCount =
    unblockedAthletes.filter(
      (result) =>
        result.hasPreferredTime
    ).length;

  const avoidAthleteCount =
    unblockedAthletes.filter(
      (result) =>
        result.hasAvoidTime
    ).length;

  const preferenceScore =
    unblockedAthletes.reduce(
      (score, result) =>
        score +
        result.preferredPriority -
        result.avoidPriority,
      0
    );


  // =======================================================
  // AVAILABILITY PERCENTAGES
  // =======================================================

  const availabilityPercentage =
    totalAthletes > 0
      ? (
          unblockedAthleteCount /
          totalAthletes
        ) * 100
      : 0;

  const conflictPercentage =
    totalAthletes > 0
      ? (
          blockedAthleteCount /
          totalAthletes
        ) * 100
      : 0;


  // =======================================================
  // RETURN GROUP RESULT
  // =======================================================

  return {
    ...window,

    durationMinutes:
      window.endMinute -
      window.startMinute,

    totalAthletes,

    blockedAthleteCount,

    unblockedAthleteCount,

    academicConflictCount,

    unavailableConflictCount,

    preferredAthleteCount,

    avoidAthleteCount,

    availabilityPercentage,

    conflictPercentage,

    isFullyUnblocked:
      totalAthletes > 0 &&
      blockedAthleteCount === 0,

    hasParticipants:
      totalAthletes > 0,

    preferenceScore,

    athleteResults,

    blockedAthletes,

    unblockedAthletes,
  };
}


// =========================================================
// REQUIRED ATTENDANCE
// =========================================================

export function getRequiredPracticeGroupAthleteCount(
  totalAthletes: number,

  requiredAttendancePercentage: number =
    DEFAULT_GROUP_REQUIRED_ATTENDANCE
): number {

  assertValidAttendancePercentage(
    requiredAttendancePercentage
  );

  if (
    !Number.isInteger(totalAthletes) ||
    totalAthletes < 0
  ) {
    throw new RangeError(
      "Total athletes must be a nonnegative integer."
    );
  }

  return Math.ceil(
    (
      totalAthletes *
      requiredAttendancePercentage
    ) / 100
  );
}


// =========================================================
// EVALUATE ATTENDANCE REQUIREMENT
// =========================================================

export function meetsPracticeGroupAttendanceRequirement(
  result: PracticeGroupAvailabilityResult,

  requiredAttendancePercentage: number =
    DEFAULT_GROUP_REQUIRED_ATTENDANCE
): boolean {

  const requiredAthleteCount =
    getRequiredPracticeGroupAthleteCount(
      result.totalAthletes,
      requiredAttendancePercentage
    );

  return (
    result.hasParticipants &&
    result.unblockedAthleteCount >=
      requiredAthleteCount
  );
}


// =========================================================
// CREATE CANDIDATE PRACTICE WINDOW
// =========================================================

export function createPracticeGroupCandidateWindow(
  result: PracticeGroupAvailabilityResult,

  requiredAttendancePercentage: number =
    DEFAULT_GROUP_REQUIRED_ATTENDANCE
): PracticeGroupCandidateWindow {

  const requiredAthleteCount =
    getRequiredPracticeGroupAthleteCount(
      result.totalAthletes,
      requiredAttendancePercentage
    );

  return {
    ...result,

    requiredAttendancePercentage,

    requiredAthleteCount,

    meetsAttendanceRequirement:
      result.hasParticipants &&
      result.unblockedAthleteCount >=
        requiredAthleteCount,
  };
}


// =========================================================
// VALIDATE SEARCH OPTIONS
// =========================================================

function validateSearchOptions(
  startMinute: number,

  endMinute: number,

  intervalMinutes: number,

  durationMinutes: number,

  requiredAttendancePercentage: number
): void {

  assertValidMinute(
    startMinute,
    "Search start minute"
  );

  assertValidMinute(
    endMinute,
    "Search end minute"
  );

  if (endMinute <= startMinute) {
    throw new RangeError(
      "Search end time must be after its start time."
    );
  }

  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes <= 0 ||
    intervalMinutes > MINUTES_PER_DAY
  ) {
    throw new RangeError(
      "Search interval must be a positive integer no greater than 1440."
    );
  }

  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes <= 0 ||
    durationMinutes >
      endMinute - startMinute
  ) {
    throw new RangeError(
      "Practice duration must fit within the search period."
    );
  }

  assertValidAttendancePercentage(
    requiredAttendancePercentage
  );
}


// =========================================================
// GENERATE POTENTIAL PRACTICE WINDOWS
// =========================================================

export function generatePracticeGroupAvailabilityWindows(
  index: PracticeGroupCommitmentIndex,

  options: PracticeGroupAvailabilitySearchOptions = {}
): PracticeGroupCandidateWindow[] {

  const {
    startMinute =
      DEFAULT_GROUP_AVAILABILITY_START_MINUTE,

    endMinute =
      DEFAULT_GROUP_AVAILABILITY_END_MINUTE,

    intervalMinutes =
      DEFAULT_GROUP_AVAILABILITY_INTERVAL,

    durationMinutes =
      DEFAULT_GROUP_PRACTICE_DURATION,

    requiredAttendancePercentage =
      DEFAULT_GROUP_REQUIRED_ATTENDANCE,

    daysOfWeek =
      [1, 2, 3, 4, 5, 6, 7],

    includeOutsideTerm = false,
  } = options;

  validateSearchOptions(
    startMinute,
    endMinute,
    intervalMinutes,
    durationMinutes,
    requiredAttendancePercentage
  );

  if (
    daysOfWeek.some(
      (day) =>
        !Number.isInteger(day) ||
        day < 1 ||
        day > 7
    )
  ) {
    throw new RangeError(
      "Days of the week must be integers between 1 and 7."
    );
  }

  const selectedDays =
    new Set(daysOfWeek);

  const windows:
    PracticeGroupCandidateWindow[] = [];


  // =======================================================
  // ITERATE THROUGH SELECTED CALENDAR DAYS
  // =======================================================

  for (const day of index.week.days) {

    if (
      !selectedDays.has(
        day.dayOfWeek
      )
    ) {
      continue;
    }

    if (
      !includeOutsideTerm &&
      !day.isWithinTerm
    ) {
      continue;
    }


    // =====================================================
    // ITERATE THROUGH POTENTIAL START TIMES
    // =====================================================

    for (
      let candidateStart = startMinute;

      candidateStart + durationMinutes <=
        endMinute;

      candidateStart += intervalMinutes
    ) {

      const candidateEnd =
        candidateStart +
        durationMinutes;

      const result =
        evaluatePracticeGroupAvailability(
          index,
          {
            date: day.date,

            startMinute:
              candidateStart,

            endMinute:
              candidateEnd,
          }
        );

      windows.push(
        createPracticeGroupCandidateWindow(
          result,
          requiredAttendancePercentage
        )
      );
    }
  }

  return windows;
}


// =========================================================
// RANK POTENTIAL PRACTICE WINDOWS
// =========================================================

export function rankPracticeGroupAvailabilityWindows(
  windows: readonly PracticeGroupCandidateWindow[]
): PracticeGroupCandidateWindow[] {

  return [...windows].sort(
    (first, second) => {

      // 1. ATTENDANCE REQUIREMENT

      const attendanceComparison =
        Number(
          second.meetsAttendanceRequirement
        ) -
        Number(
          first.meetsAttendanceRequirement
        );

      if (attendanceComparison !== 0) {
        return attendanceComparison;
      }


      // 2. AVAILABILITY PERCENTAGE

      const availabilityComparison =
        second.availabilityPercentage -
        first.availabilityPercentage;

      if (availabilityComparison !== 0) {
        return availabilityComparison;
      }


      // 3. WEIGHTED SOFT PREFERENCES

      const preferenceComparison =
        second.preferenceScore -
        first.preferenceScore;

      if (preferenceComparison !== 0) {
        return preferenceComparison;
      }


      // 4. FEWER AVOID PREFERENCES

      const avoidComparison =
        first.avoidAthleteCount -
        second.avoidAthleteCount;

      if (avoidComparison !== 0) {
        return avoidComparison;
      }


      // 5. CHRONOLOGICAL TIEBREAKER

      return (
        first.date.localeCompare(
          second.date
        ) ||
        first.startMinute -
          second.startMinute ||
        first.endMinute -
          second.endMinute
      );
    }
  );
}


// =========================================================
// GET QUALIFYING PRACTICE WINDOWS
// =========================================================

export function getQualifyingPracticeGroupWindows(
  windows: readonly PracticeGroupCandidateWindow[]
): PracticeGroupCandidateWindow[] {

  return rankPracticeGroupAvailabilityWindows(
    windows.filter(
      (window) =>
        window.meetsAttendanceRequirement
    )
  );
}


// =========================================================
// GET FULLY UNBLOCKED PRACTICE WINDOWS
// =========================================================

export function getFullyUnblockedPracticeGroupWindows(
  windows: readonly PracticeGroupCandidateWindow[]
): PracticeGroupCandidateWindow[] {

  return rankPracticeGroupAvailabilityWindows(
    windows.filter(
      (window) =>
        window.isFullyUnblocked
    )
  );
}


// =========================================================
// GET BEST PRACTICE WINDOWS
// =========================================================

export function getBestPracticeGroupAvailabilityWindows(
  windows: readonly PracticeGroupCandidateWindow[],

  limit: number = 10
): PracticeGroupCandidateWindow[] {

  if (
    !Number.isInteger(limit) ||
    limit < 0
  ) {
    throw new RangeError(
      "Window limit must be a nonnegative integer."
    );
  }

  return getQualifyingPracticeGroupWindows(
    windows
  ).slice(0, limit);
}


// =========================================================
// WEEKLY AVAILABILITY SUMMARY
// =========================================================

export function getPracticeGroupWeeklyAvailabilitySummary(
  windows: readonly PracticeGroupCandidateWindow[],

  totalAthletes: number =
    windows[0]?.totalAthletes ?? 0
): PracticeGroupWeeklyAvailabilitySummary {

  const totalWindows =
    windows.length;

  const fullyUnblockedWindows =
    windows.filter(
      (window) =>
        window.isFullyUnblocked
    ).length;

  const qualifyingWindows =
    windows.filter(
      (window) =>
        window.meetsAttendanceRequirement
    ).length;

  const nonqualifyingWindows =
    totalWindows -
    qualifyingWindows;

  const averageAvailabilityPercentage =
    totalWindows > 0
      ? windows.reduce(
          (total, window) =>
            total +
            window.availabilityPercentage,
          0
        ) / totalWindows
      : 0;

  const bestAvailabilityPercentage =
    windows.reduce(
      (maximum, window) =>
        Math.max(
          maximum,
          window.availabilityPercentage
        ),
      0
    );

  const bestWindow =
    getBestPracticeGroupAvailabilityWindows(
      windows,
      1
    )[0] ?? null;

  return {
    totalAthletes,

    totalWindows,

    fullyUnblockedWindows,

    qualifyingWindows,

    nonqualifyingWindows,

    averageAvailabilityPercentage,

    bestAvailabilityPercentage,

    bestWindow,
  };
}