import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import {
  scheduledEventTimeToMinutes,
  type ResolvedScheduledEvent,
  type CreateScheduledEventInput,
} from "@repo/supabase/types/scheduled-events";

import type {
  CalendarWeek,
} from "./weekly-calendar";

import {
  assertValidSchedulingWindow,
  getUniqueSchedulingAthletes,
  buildSchedulingConflictEvaluation,
  type SchedulingCandidate,
  type SchedulingConflictEvaluation,
  type AthleteSchedulingConflictResult,
} from "./scheduling-conflicts";

import {
  buildSchedulingCommitmentIndex,
  evaluateSchedulingCommitments,
  type SchedulingCommitmentIndex,
  type SchedulingCommitmentEvaluation,
  type SchedulingPreferenceMatch,
} from "./scheduling-commitment-conflicts";

import {
  buildSchedulingEventIndex,
  evaluateSchedulingEventConflicts,
  createSchedulingCandidateFromEvent,
  type SchedulingEventIndex,
  type SchedulingEventConflictEvaluation,
} from "./scheduling-event-conflicts";


// =========================================================
// ENGINE INPUT
// =========================================================

export type SchedulingConflictEngineInput = {
  teamId: string;

  organizationId: string;

  week: CalendarWeek;

  athletes: readonly RosterAthlete[];

  groups: readonly ResolvedPracticeGroup[];

  meetings: readonly ClassCalendarMeeting[];

  availability: readonly AthleteAvailability[];

  events: readonly ResolvedScheduledEvent[];
};


// =========================================================
// ENGINE INDEX
// =========================================================

export type SchedulingConflictEngine = {
  teamId: string;

  organizationId: string;

  week: CalendarWeek;

  athletes: RosterAthlete[];

  groups: ResolvedPracticeGroup[];

  groupsById:
    Map<string, ResolvedPracticeGroup>;

  athletesById:
    Map<string, RosterAthlete>;

  commitmentIndex:
    SchedulingCommitmentIndex;

  eventIndex:
    SchedulingEventIndex;
};


// =========================================================
// PARTICIPANT RESOLUTION
// =========================================================

export type SchedulingParticipantResolution = {
  requestedGroupIds: string[];

  groups: ResolvedPracticeGroup[];

  athletes: RosterAthlete[];

  inactiveGroupIds: string[];

  unresolvedGroupIds: string[];

  unresolvedAthleteIds: string[];

  emptyGroupIds: string[];

  totalGroups: number;

  totalAthletes: number;

  hasParticipants: boolean;

  hasInactiveGroups: boolean;

  hasUnresolvedGroups: boolean;

  hasUnresolvedAthletes: boolean;

  hasEmptyGroups: boolean;

  isValid: boolean;
};


// =========================================================
// ATHLETE PREFERENCE RESULT
// =========================================================

export type UnifiedAthleteSchedulingResult =
  AthleteSchedulingConflictResult & {
    preferredMatches:
      SchedulingPreferenceMatch[];

    preferredPriority: number;

    avoidPriority: number;

    preferenceScore: number;

    hasPreferredTime: boolean;
  };


// =========================================================
// UNIFIED EVALUATION
// =========================================================

export type UnifiedSchedulingConflictEvaluation =
  Omit<SchedulingConflictEvaluation, "athleteResults"> & {
    participants:
      SchedulingParticipantResolution;

    commitmentEvaluation:
      SchedulingCommitmentEvaluation;

    eventEvaluation:
      SchedulingEventConflictEvaluation;

    athleteResults:
      UnifiedAthleteSchedulingResult[];

    preferredMatches:
      SchedulingPreferenceMatch[];

    preferredAthleteCount: number;

    preferenceScore: number;

    hasParticipantWarnings: boolean;

    isEligibleForAutomaticScheduling:
      boolean;
  };


// =========================================================
// WEEKLY SUMMARY
// =========================================================

export type WeeklySchedulingConflictSummary = {
  totalEvents: number;

  eventsWithConflicts: number;

  eventsWithHardConflicts: number;

  eventsWithSoftConflicts: number;

  eventsWithoutConflicts: number;

  eventsWithoutParticipants: number;

  eventsWithParticipantWarnings: number;

  totalUniqueConflicts: number;

  totalUniqueHardConflicts: number;

  totalUniqueSoftConflicts: number;

  affectedAthleteCount: number;

  hardConflictAthleteCount: number;

  softConflictAthleteCount: number;

  hasHardConflicts: boolean;

  hasSoftConflicts: boolean;
};


// =========================================================
// WEEKLY EVALUATION
// =========================================================

export type WeeklySchedulingConflictEvaluation = {
  week: CalendarWeek;

  evaluations:
    UnifiedSchedulingConflictEvaluation[];

  evaluationsByEventId:
    Map<
      string,
      UnifiedSchedulingConflictEvaluation
    >;

  summary:
    WeeklySchedulingConflictSummary;
};


// =========================================================
// BUILD UNIFIED CONFLICT ENGINE
// =========================================================

export function buildSchedulingConflictEngine(
  input: SchedulingConflictEngineInput
): SchedulingConflictEngine {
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

          athlete.organizationId ===
            organizationId
      )
    );

  const athletesById = new Map(
    athletes.map(
      (athlete) => [
        athlete.id,
        athlete,
      ]
    )
  );

  const groupsById =
    new Map<
      string,
      ResolvedPracticeGroup
    >();

  for (const group of input.groups) {
    if (
      group.teamId !== teamId ||
      group.organizationId !==
        organizationId
    ) {
      continue;
    }

    if (!groupsById.has(group.id)) {
      groupsById.set(
        group.id,
        group
      );
    }
  }

  const groups =
    [...groupsById.values()].sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||

        a.name.localeCompare(b.name) ||

        a.id.localeCompare(b.id)
    );

  const commitmentIndex =
    buildSchedulingCommitmentIndex({
      teamId,

      organizationId,

      athletes,

      meetings: input.meetings,

      availability: input.availability,

      week,
    });

  const eventIndex =
    buildSchedulingEventIndex({
      teamId,

      organizationId,

      events: input.events,
    });

  return {
    teamId,

    organizationId,

    week,

    athletes,

    groups,

    groupsById,

    athletesById,

    commitmentIndex,

    eventIndex,
  };
}


// =========================================================
// VALIDATE CANDIDATE
// =========================================================

export function assertSchedulingCandidateScope(
  engine: SchedulingConflictEngine,
  candidate: SchedulingCandidate
): void {
  assertValidSchedulingWindow(
    candidate
  );

  if (
    candidate.teamId !==
      engine.teamId ||

    candidate.organizationId !==
      engine.organizationId
  ) {
    throw new Error(
      "The scheduling candidate does not " +
      "belong to the active team."
    );
  }

  const isWithinWeek =
    engine.week.days.some(
      (day) =>
        day.date === candidate.date
    );

  if (!isWithinWeek) {
    throw new Error(
      "The scheduling candidate is outside " +
      "the indexed calendar week."
    );
  }
}


export function resolveSchedulingParticipants(
  engine: SchedulingConflictEngine,
  candidate: SchedulingCandidate
): SchedulingParticipantResolution {
  assertSchedulingCandidateScope(
    engine,
    candidate
  );

  const requestedGroupIds = [
    ...new Set(
      candidate.practiceGroupIds
    ),
  ];

  const groups:
    ResolvedPracticeGroup[] = [];

  const inactiveGroupIds:
    string[] = [];

  const unresolvedGroupIds:
    string[] = [];

  const emptyGroupIds:
    string[] = [];

  const unresolvedAthleteIds =
    new Set<string>();

  const selectedAthletes =
    new Map<string, RosterAthlete>();

  for (
    const groupId of requestedGroupIds
  ) {
    const group =
      engine.groupsById.get(
        groupId
      );

    if (!group) {
      unresolvedGroupIds.push(
        groupId
      );

      continue;
    }

    groups.push(group);

    if (!group.isActive) {
      inactiveGroupIds.push(
        group.id
      );
    }

    let resolvedGroupAthleteCount = 0;

    for (const athlete of group.athletes) {
      const indexedAthlete =
        engine.athletesById.get(
          athlete.id
        );

      if (!indexedAthlete) {
        unresolvedAthleteIds.add(
          athlete.id
        );

        continue;
      }

      selectedAthletes.set(
        indexedAthlete.id,
        indexedAthlete
      );

      resolvedGroupAthleteCount += 1;
    }

    if (
      resolvedGroupAthleteCount === 0
    ) {
      emptyGroupIds.push(
        group.id
      );
    }
  }

  const athletes =
    getUniqueSchedulingAthletes(
      [...selectedAthletes.values()]
    );

  const hasParticipants =
    athletes.length > 0;

  const hasInactiveGroups =
    inactiveGroupIds.length > 0;

  const hasUnresolvedGroups =
    unresolvedGroupIds.length > 0;

  const hasUnresolvedAthletes =
    unresolvedAthleteIds.size > 0;

  const hasEmptyGroups =
    emptyGroupIds.length > 0;

  return {
    requestedGroupIds,

    groups,

    athletes,

    inactiveGroupIds,

    unresolvedGroupIds,

    unresolvedAthleteIds: [
      ...unresolvedAthleteIds,
    ],

    emptyGroupIds,

    totalGroups:
      groups.length,

    totalAthletes:
      athletes.length,

    hasParticipants,

    hasInactiveGroups,

    hasUnresolvedGroups,

    hasUnresolvedAthletes,

    hasEmptyGroups,

    isValid:
      requestedGroupIds.length > 0 &&

      !hasInactiveGroups &&

      !hasUnresolvedGroups &&

      !hasUnresolvedAthletes,
  };
}


export function createSchedulingCandidateFromInput(
  teamId: string,
  organizationId: string,
  input: CreateScheduledEventInput,
  excludedScheduledEventId?: string
): SchedulingCandidate {
  const candidate: SchedulingCandidate = {
    teamId,

    organizationId,

    title: input.title.trim(),

    eventType: input.eventType,

    date: input.eventDate,

    startMinute:
      scheduledEventTimeToMinutes(
        input.startTime
      ),

    endMinute:
      scheduledEventTimeToMinutes(
        input.endTime
      ),

    practiceGroupIds: [
      ...new Set(
        input.practiceGroupIds
      ),
    ],

    ...(excludedScheduledEventId
      ? {
          excludedScheduledEventId,
        }
      : {}),
  };

  assertValidSchedulingWindow(
    candidate
  );

  return candidate;
}



function buildUnifiedAthleteResults(
  evaluation: SchedulingConflictEvaluation,
  commitmentEvaluation:
    SchedulingCommitmentEvaluation
): UnifiedAthleteSchedulingResult[] {
  const commitmentsByAthlete =
    new Map(
      commitmentEvaluation
        .athleteResults
        .map(
          (result) => [
            result.athlete.id,
            result,
          ]
        )
    );

  return evaluation.athleteResults.map(
    (result) => {
      const commitments =
        commitmentsByAthlete.get(
          result.athlete.id
        );

      const preferredPriority =
        commitments?.preferredPriority ??
        0;

      const avoidPriority =
        commitments?.avoidPriority ??
        0;

      const preferredMatches =
        commitments?.preferredMatches ??
        [];

      // All hard conflicts take precedence,
      // including overlapping scheduled events.

      const preferenceScore =
        result.hasHardConflict
          ? 0
          : preferredPriority -
            avoidPriority;

      return {
        ...result,

        preferredMatches,

        preferredPriority,

        avoidPriority,

        preferenceScore,

        hasPreferredTime:
          preferredMatches.length > 0,
      };
    }
  );
}



export function evaluateSchedulingCandidate(
  engine: SchedulingConflictEngine,
  candidate: SchedulingCandidate
): UnifiedSchedulingConflictEvaluation {
  assertSchedulingCandidateScope(
    engine,
    candidate
  );

  // Resolve the actual participating athletes.

  const participants =
    resolveSchedulingParticipants(
      engine,
      candidate
    );

  const athleteIds =
    participants.athletes.map(
      (athlete) => athlete.id
    );

  // Evaluate classes and availability rules.

  const commitmentEvaluation =
    evaluateSchedulingCommitments(
      engine.commitmentIndex,

      candidate,

      athleteIds
    );

  // Evaluate overlapping scheduled events.

  const eventEvaluation =
    evaluateSchedulingEventConflicts(
      engine.eventIndex,

      candidate,

      participants.athletes
    );

  // Combine and deduplicate all conflicts.

  const evaluation =
    buildSchedulingConflictEvaluation(
      candidate,

      participants.athletes,

      [
        ...commitmentEvaluation.conflicts,

        ...eventEvaluation.conflicts,
      ]
    );

  // Recalculate preference scores after
  // considering every hard conflict type.

  const athleteResults =
    buildUnifiedAthleteResults(
      evaluation,
      commitmentEvaluation
    );

  const preferenceScore =
    athleteResults.reduce(
      (total, result) =>
        total + result.preferenceScore,
      0
    );

  const preferredAthleteCount =
    athleteResults.filter(
      (result) =>
        result.isUnblocked &&
        result.hasPreferredTime
    ).length;

  const preferredMatches =
    athleteResults
      .filter(
        (result) =>
          result.isUnblocked
      )
      .flatMap(
        (result) =>
          result.preferredMatches
      );

  const hasParticipantWarnings =
    !participants.isValid ||

    !participants.hasParticipants ||

    participants.hasEmptyGroups;

  const isEligibleForAutomaticScheduling =
    participants.isValid &&

    participants.hasParticipants &&

    !participants.hasEmptyGroups &&

    evaluation.summary.isFullyUnblocked;

  return {
    ...evaluation,

    participants,

    commitmentEvaluation,

    eventEvaluation,

    athleteResults,

    preferredMatches,

    preferredAthleteCount,

    preferenceScore,

    hasParticipantWarnings,

    isEligibleForAutomaticScheduling,
  };
}



export function evaluateScheduledEventInput(
  engine: SchedulingConflictEngine,
  input: CreateScheduledEventInput,
  excludedScheduledEventId?: string
): UnifiedSchedulingConflictEvaluation {
  const candidate =
    createSchedulingCandidateFromInput(
      engine.teamId,

      engine.organizationId,

      input,

      excludedScheduledEventId
    );

  return evaluateSchedulingCandidate(
    engine,
    candidate
  );
}



export function evaluateExistingSchedulingCandidate(
  engine: SchedulingConflictEngine,
  event: ResolvedScheduledEvent
): UnifiedSchedulingConflictEvaluation {
  const candidate =
    createSchedulingCandidateFromEvent(
      event
    );

  return evaluateSchedulingCandidate(
    engine,
    candidate
  );
}



function getWeeklyConflictKey(
  evaluation:
    UnifiedSchedulingConflictEvaluation,

  conflict:
    UnifiedSchedulingConflictEvaluation[
      "conflicts"
    ][number]
): string {
  const eventId =
    evaluation.candidate
      .excludedScheduledEventId;

  if (!eventId) {
    throw new Error(
      "Weekly conflict summaries require " +
      "existing scheduled event IDs."
    );
  }

  // An overlap between events A and B
  // should be counted only once per athlete,
  // regardless of which event was evaluated.

  if (
    conflict.type === "scheduled_event"
  ) {
    const eventPair = [
      eventId,
      conflict.source.id,
    ].sort();

    return JSON.stringify([
      conflict.type,

      conflict.teamAthleteId,

      ...eventPair,
    ]);
  }

  // A class or availability conflict
  // affecting two different events should
  // count separately for each event.

  return JSON.stringify([
    eventId,

    conflict.id,
  ]);
}


export function getWeeklySchedulingConflictSummary(
  evaluations:
    readonly UnifiedSchedulingConflictEvaluation[]
): WeeklySchedulingConflictSummary {
  const uniqueConflicts =
    new Map<
      string,
      UnifiedSchedulingConflictEvaluation[
        "conflicts"
      ][number]
    >();

  for (const evaluation of evaluations) {
    for (
      const conflict of evaluation.conflicts
    ) {
      const key =
        getWeeklyConflictKey(
          evaluation,
          conflict
        );

      if (!uniqueConflicts.has(key)) {
        uniqueConflicts.set(
          key,
          conflict
        );
      }
    }
  }

  const conflicts = [
    ...uniqueConflicts.values(),
  ];

  const hardConflicts =
    conflicts.filter(
      (conflict) =>
        conflict.severity === "hard"
    );

  const softConflicts =
    conflicts.filter(
      (conflict) =>
        conflict.severity === "soft"
    );

  const affectedAthleteIds =
    new Set(
      conflicts.map(
        (conflict) =>
          conflict.teamAthleteId
      )
    );

  const hardConflictAthleteIds =
    new Set(
      hardConflicts.map(
        (conflict) =>
          conflict.teamAthleteId
      )
    );

  const softConflictAthleteIds =
    new Set(
      softConflicts.map(
        (conflict) =>
          conflict.teamAthleteId
      )
    );

  return {
    totalEvents:
      evaluations.length,

    eventsWithConflicts:
      evaluations.filter(
        (evaluation) =>
          evaluation.summary.hasConflicts
      ).length,

    eventsWithHardConflicts:
      evaluations.filter(
        (evaluation) =>
          evaluation.summary
            .hasHardConflicts
      ).length,

    eventsWithSoftConflicts:
      evaluations.filter(
        (evaluation) =>
          evaluation.summary
            .hasSoftConflicts
      ).length,

    eventsWithoutConflicts:
      evaluations.filter(
        (evaluation) =>
          evaluation.summary.isConflictFree
      ).length,

    eventsWithoutParticipants:
      evaluations.filter(
        (evaluation) =>
          !evaluation.summary
            .hasParticipants
      ).length,

    eventsWithParticipantWarnings:
      evaluations.filter(
        (evaluation) =>
          evaluation.hasParticipantWarnings
      ).length,

    totalUniqueConflicts:
      conflicts.length,

    totalUniqueHardConflicts:
      hardConflicts.length,

    totalUniqueSoftConflicts:
      softConflicts.length,

    affectedAthleteCount:
      affectedAthleteIds.size,

    hardConflictAthleteCount:
      hardConflictAthleteIds.size,

    softConflictAthleteCount:
      softConflictAthleteIds.size,

    hasHardConflicts:
      hardConflicts.length > 0,

    hasSoftConflicts:
      softConflicts.length > 0,
  };
}



export function evaluateWeeklySchedulingConflicts(
  engine: SchedulingConflictEngine
): WeeklySchedulingConflictEvaluation {
  const weekDates =
    new Set(
      engine.week.days.map(
        (day) => day.date
      )
    );

  const evaluations:
    UnifiedSchedulingConflictEvaluation[] = [];

  const evaluationsByEventId =
    new Map<
      string,
      UnifiedSchedulingConflictEvaluation
    >();

  for (
    const indexedEvent of
    engine.eventIndex.events
  ) {
    const event =
      indexedEvent.event;

    if (
      !weekDates.has(
        event.eventDate
      )
    ) {
      continue;
    }

    const evaluation =
      evaluateExistingSchedulingCandidate(
        engine,
        event
      );

    evaluations.push(
      evaluation
    );

    evaluationsByEventId.set(
      event.id,
      evaluation
    );
  }

  return {
    week: engine.week,

    evaluations,

    evaluationsByEventId,

    summary:
      getWeeklySchedulingConflictSummary(
        evaluations
      ),
  };
}



export function isSchedulingCandidateEligible(
  evaluation:
    UnifiedSchedulingConflictEvaluation
): boolean {
  return (
    evaluation
      .isEligibleForAutomaticScheduling
  );
}



export function rankSchedulingCandidates(
  evaluations:
    readonly UnifiedSchedulingConflictEvaluation[]
): UnifiedSchedulingConflictEvaluation[] {
  return [...evaluations].sort(
    (a, b) =>
      Number(
        b.isEligibleForAutomaticScheduling
      ) -
        Number(
          a.isEligibleForAutomaticScheduling
        ) ||

      Number(
        b.participants.isValid
      ) -
        Number(
          a.participants.isValid
        ) ||

      Number(
        b.summary.hasParticipants
      ) -
        Number(
          a.summary.hasParticipants
        ) ||

      b.summary.availabilityPercentage -
        a.summary.availabilityPercentage ||

      a.summary.hardConflictAthleteCount -
        b.summary.hardConflictAthleteCount ||

      b.preferenceScore -
        a.preferenceScore ||

      a.summary.softConflictAthleteCount -
        b.summary.softConflictAthleteCount ||

      a.candidate.date.localeCompare(
        b.candidate.date
      ) ||

      a.candidate.startMinute -
        b.candidate.startMinute ||

      a.candidate.endMinute -
        b.candidate.endMinute
  );
}



export function getEligibleSchedulingCandidates(
  evaluations:
    readonly UnifiedSchedulingConflictEvaluation[]
): UnifiedSchedulingConflictEvaluation[] {
  return rankSchedulingCandidates(
    evaluations.filter(
      isSchedulingCandidateEligible
    )
  );
}


export function getBestSchedulingCandidate(
  evaluations:
    readonly UnifiedSchedulingConflictEvaluation[]
): UnifiedSchedulingConflictEvaluation | null {
  return (
    getEligibleSchedulingCandidates(
      evaluations
    )[0] ?? null
  );
}