
import type {
  ResolvedSchedulingRequirement,
} from "@repo/supabase/types/scheduling-requirements";

import type {
  CreateScheduledEventInput,
} from "@repo/supabase/types/scheduled-events";

import {
  evaluateSchedulingCandidate,
  type SchedulingConflictEngine,
  type UnifiedSchedulingConflictEvaluation,
} from "@/lib/scheduling-conflict-engine";

import type {
  SchedulingCandidate,
} from "@/lib/scheduling-conflicts";


// =========================================================
// CONSTANTS
// =========================================================

export const AUTOMATIC_SCHEDULING_INCREMENT_MINUTES = 15;

const MINUTES_PER_DAY = 1440;


// =========================================================
// GENERATION INPUT
// =========================================================

export type AutomaticSchedulingInput = {
  engine: SchedulingConflictEngine;

  requirements:
    readonly ResolvedSchedulingRequirement[];
};


// =========================================================
// GENERATED SESSION
// =========================================================

export type GeneratedSchedulingSession = {
  id: string;

  requirementId: string;

  requirementName: string;

  sessionNumber: number;

  event: CreateScheduledEventInput;

  athleteIds: string[];

  athleteCount: number;

  startMinute: number;

  endMinute: number;

  durationMinutes: number;

  priority: number;

  preferenceScore: number;

  preferredAthleteCount: number;

  softConflictCount: number;

  softConflictAthleteCount: number;

  isPreferredDay: boolean;
};


// =========================================================
// UNSCHEDULED REASONS
// =========================================================

export type UnscheduledSessionReason =
  | "invalid_requirement"
  | "invalid_participants"
  | "no_candidate_windows"
  | "existing_conflicts"
  | "generated_session_conflicts"
  | "session_constraints";


// =========================================================
// UNSCHEDULED REQUIREMENT
// =========================================================

export type UnscheduledSchedulingRequirement = {
  requirementId: string;

  requirementName: string;

  requestedSessions: number;

  scheduledSessions: number;

  unscheduledSessions: number;

  durationMinutes: number;

  priority: number;

  reason: UnscheduledSessionReason;

  message: string;
};


// =========================================================
// REQUIREMENT RESULT
// =========================================================

export type SchedulingRequirementGenerationResult = {
  requirementId: string;

  requirementName: string;

  requestedSessions: number;

  scheduledSessions: number;

  unscheduledSessions: number;

  requestedMinutes: number;

  scheduledMinutes: number;

  isFullyScheduled: boolean;
};


// =========================================================
// GENERATION SUMMARY
// =========================================================

export type AutomaticSchedulingSummary = {
  totalRequirements: number;

  activeRequirements: number;

  inactiveRequirements: number;

  fullyScheduledRequirements: number;

  partiallyScheduledRequirements: number;

  unscheduledRequirements: number;

  requestedSessions: number;

  scheduledSessions: number;

  unscheduledSessions: number;

  requestedMinutes: number;

  scheduledMinutes: number;

  unscheduledMinutes: number;

  completionPercentage: number;

  sessionsWithSoftConflicts: number;

  totalSoftConflicts: number;

  uniqueScheduledAthletes: number;

  isComplete: boolean;
};


// =========================================================
// GENERATION RESULT
// =========================================================

export type AutomaticSchedulingResult = {
  teamId: string;

  organizationId: string;

  weekStartDate: string;

  weekEndDate: string;

  sessions: GeneratedSchedulingSession[];

  unscheduledRequirements:
    UnscheduledSchedulingRequirement[];

  requirementResults:
    SchedulingRequirementGenerationResult[];

  summary: AutomaticSchedulingSummary;
};


// =========================================================
// INTERNAL CANDIDATE
// =========================================================

type AutomaticSchedulingCandidate = {
  candidate: SchedulingCandidate;

  dayOfWeek: number;

  isPreferredDay: boolean;

  evaluation:
    UnifiedSchedulingConflictEvaluation;

  athleteIds: string[];
};


// =========================================================
// CANDIDATE SEARCH RESULT
// =========================================================

type CandidateSearchResult = {
  candidates: AutomaticSchedulingCandidate[];

  totalCandidateWindows: number;

  invalidParticipantWindows: number;

  hardConflictWindows: number;
};


// =========================================================
// TIME HELPERS
// =========================================================

function timeToMinutes(
  time: string
): number {
  const match =
    /^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/.exec(
      time
    );

  if (!match) {
    throw new Error(
      `Invalid scheduling time: ${time}`
    );
  }

  const hours = Number(match[1]);

  const minutes = Number(match[2]);

  const seconds = Number(match[3] ?? 0);

  const fractionalSeconds = Number(
    `0.${match[4] ?? "0"}`
  );

  if (
    hours < 0 ||
    hours > 24 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59 ||
    (
      hours === 24 &&
      (
        minutes !== 0 ||
        seconds !== 0 ||
        fractionalSeconds !== 0
      )
    )
  ) {
    throw new Error(
      `Invalid scheduling time: ${time}`
    );
  }

  return (
    hours * 60 +
    minutes +
    (seconds + fractionalSeconds) / 60
  );
}


function minutesToTime(
  minutes: number
): string {
  if (
    !Number.isInteger(minutes) ||
    minutes < 0 ||
    minutes > MINUTES_PER_DAY
  ) {
    throw new Error(
      `Invalid scheduling minute: ${minutes}`
    );
  }

  if (minutes === MINUTES_PER_DAY) {
    return "24:00";
  }

  const hours =
    Math.floor(minutes / 60);

  const remainingMinutes =
    minutes % 60;

  return (
    `${String(hours).padStart(2, "0")}:` +
    `${String(remainingMinutes).padStart(2, "0")}`
  );
}


function roundUpToSchedulingIncrement(
  minutes: number
): number {
  return (
    Math.ceil(
      minutes /
        AUTOMATIC_SCHEDULING_INCREMENT_MINUTES
    ) *
    AUTOMATIC_SCHEDULING_INCREMENT_MINUTES
  );
}


// =========================================================
// DATE HELPERS
// =========================================================

function getDateDayOfWeek(
  date: string
): number {
  const parsedDate =
    new Date(`${date}T00:00:00Z`);

  if (
    !Number.isFinite(
      parsedDate.getTime()
    )
  ) {
    throw new Error(
      `Invalid scheduling date: ${date}`
    );
  }

  const day =
    parsedDate.getUTCDay();

  // ISO weekday:
  // Monday = 1, Sunday = 7.

  return day === 0 ? 7 : day;
}


function getDaysBetweenDates(
  firstDate: string,
  secondDate: string
): number {
  const first =
    new Date(
      `${firstDate}T00:00:00Z`
    ).getTime();

  const second =
    new Date(
      `${secondDate}T00:00:00Z`
    ).getTime();

  return Math.abs(
    (second - first) /
      86400000
  );
}


// =========================================================
// REQUIREMENT ORDERING
// =========================================================

function sortRequirementsForGeneration(
  requirements:
    readonly ResolvedSchedulingRequirement[]
): ResolvedSchedulingRequirement[] {
  return [...requirements].sort(
    (a, b) =>
      // Higher priority first.
      b.priority - a.priority ||

      // More restricted days first.
      a.allowedDays.length -
        b.allowedDays.length ||

      // Narrower time windows first.
      (
        timeToMinutes(a.latestEndTime) -
        timeToMinutes(a.earliestStartTime)
      ) -
      (
        timeToMinutes(b.latestEndTime) -
        timeToMinutes(b.earliestStartTime)
      ) ||

      // Larger weekly demand first.
      b.weeklyRequiredMinutes -
        a.weeklyRequiredMinutes ||

      // Larger groups first.
      b.athleteCount -
        a.athleteCount ||

      // Stable deterministic ordering.
      a.sortOrder - b.sortOrder ||

      a.name.localeCompare(b.name) ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// VALIDATE REQUIREMENT SCOPE
// =========================================================

function assertRequirementScope(
  engine: SchedulingConflictEngine,

  requirement: ResolvedSchedulingRequirement
): void {
  if (
    requirement.teamId !== engine.teamId ||
    requirement.organizationId !==
      engine.organizationId
  ) {
    throw new Error(
      "A scheduling requirement does not " +
      "belong to the active team."
    );
  }
}


// =========================================================
// REQUIREMENT VALIDATION
// =========================================================

function isValidRequirement(
  requirement: ResolvedSchedulingRequirement
): boolean {
  if (
    !requirement.isActive ||
    !requirement.isSchedulable ||
    !requirement.hasParticipants ||
    !requirement.hasFeasibleFrequency ||
    !requirement.hasFeasibleTimeWindow ||
    requirement.practiceGroupIds.length === 0 ||
    requirement.allowedDays.length === 0
  ) {
    return false;
  }

  if (
    !Number.isInteger(
      requirement.durationMinutes
    ) ||
    requirement.durationMinutes <= 0 ||
    requirement.durationMinutes %
      AUTOMATIC_SCHEDULING_INCREMENT_MINUTES !== 0 ||
    !Number.isInteger(
      requirement.sessionsPerWeek
    ) ||
    requirement.sessionsPerWeek <= 0 ||
    !Number.isInteger(
      requirement.maxSessionsPerDay
    ) ||
    requirement.maxSessionsPerDay <= 0 ||
    !Number.isInteger(
      requirement.minDaysBetweenSessions
    ) ||
    requirement.minDaysBetweenSessions < 0
  ) {
    return false;
  }

  try {
    const earliest =
      timeToMinutes(
        requirement.earliestStartTime
      );

    const latest =
      timeToMinutes(
        requirement.latestEndTime
      );

    return (
      latest > earliest &&
      latest - earliest >=
        requirement.durationMinutes
    );
  } catch {
    return false;
  }
}


// =========================================================
// BUILD CANDIDATE WINDOWS
// =========================================================

function buildRequirementCandidates(
  engine: SchedulingConflictEngine,

  requirement: ResolvedSchedulingRequirement
): CandidateSearchResult {
  assertRequirementScope(
    engine,
    requirement
  );

  const candidates:
    AutomaticSchedulingCandidate[] = [];

  let totalCandidateWindows = 0;

  let invalidParticipantWindows = 0;

  let hardConflictWindows = 0;

  const earliestStart =
    roundUpToSchedulingIncrement(
      timeToMinutes(
        requirement.earliestStartTime
      )
    );

  const latestEnd =
    timeToMinutes(
      requirement.latestEndTime
    );

  const latestStart =
    latestEnd -
    requirement.durationMinutes;

  const allowedDays =
    new Set<number>(
      requirement.allowedDays
    );

  const preferredDays =
    new Set<number>(
      requirement.preferredDays
    );

  for (const day of engine.week.days) {
    const dayOfWeek =
      getDateDayOfWeek(day.date);

    if (!allowedDays.has(dayOfWeek)) {
      continue;
    }

    for (
      let startMinute = earliestStart;

      startMinute <= latestStart;

      startMinute +=
        AUTOMATIC_SCHEDULING_INCREMENT_MINUTES
    ) {
      const endMinute =
        startMinute +
        requirement.durationMinutes;

      const candidate: SchedulingCandidate = {
        teamId: engine.teamId,

        organizationId:
          engine.organizationId,

        title: requirement.name,

        eventType: requirement.eventType,

        date: day.date,

        startMinute,

        endMinute,

        practiceGroupIds: [
          ...requirement.practiceGroupIds,
        ],
      };

      totalCandidateWindows += 1;

      const evaluation =
        evaluateSchedulingCandidate(
          engine,
          candidate
        );

      if (
        !evaluation.participants.isValid ||
        !evaluation.participants.hasParticipants ||
        evaluation.participants.hasEmptyGroups
      ) {
        invalidParticipantWindows += 1;

        continue;
      }

      if (
        !evaluation.isEligibleForAutomaticScheduling
      ) {
        hardConflictWindows += 1;

        continue;
      }

      candidates.push({
        candidate,

        dayOfWeek,

        isPreferredDay:
          preferredDays.has(dayOfWeek),

        evaluation,

        athleteIds:
          evaluation.participants.athletes.map(
            (athlete) => athlete.id
          ),
      });
    }
  }

  return {
    candidates,

    totalCandidateWindows,

    invalidParticipantWindows,

    hardConflictWindows,
  };
}


// =========================================================
// GENERATED SESSION CONFLICT DETECTION
// =========================================================

function hasGeneratedSessionConflict(
  candidate: AutomaticSchedulingCandidate,

  generatedSessions:
    readonly GeneratedSchedulingSession[]
): boolean {
  const candidateAthleteIds =
    new Set(candidate.athleteIds);

  for (const session of generatedSessions) {
    if (
      session.event.eventDate !==
      candidate.candidate.date
    ) {
      continue;
    }

    const overlaps =
      candidate.candidate.startMinute <
        session.endMinute &&

      candidate.candidate.endMinute >
        session.startMinute;

    if (!overlaps) {
      continue;
    }

    const hasSharedAthlete =
      session.athleteIds.some(
        (athleteId) =>
          candidateAthleteIds.has(athleteId)
      );

    if (hasSharedAthlete) {
      return true;
    }
  }

  return false;
}


// =========================================================
// REQUIREMENT SESSION CONSTRAINTS
// =========================================================

function satisfiesSessionConstraints(
  candidate: AutomaticSchedulingCandidate,

  requirement: ResolvedSchedulingRequirement,

  requirementSessions:
    readonly GeneratedSchedulingSession[]
): boolean {
  const candidateDate =
    candidate.candidate.date;

  const sessionsOnSameDay =
    requirementSessions.filter(
      (session) =>
        session.event.eventDate ===
        candidateDate
    ).length;

  if (
    sessionsOnSameDay >=
    requirement.maxSessionsPerDay
  ) {
    return false;
  }

  if (
    requirement.minDaysBetweenSessions > 0
  ) {
    for (const session of requirementSessions) {
      const daysBetween =
        getDaysBetweenDates(
          candidateDate,
          session.event.eventDate
        );

      if (
        daysBetween <
        requirement.minDaysBetweenSessions
      ) {
        return false;
      }
    }
  }

  return true;
}


// =========================================================
// DAILY SESSION COUNT
// =========================================================

function getSessionsOnDate(
  date: string,

  sessions:
    readonly GeneratedSchedulingSession[]
): number {
  return sessions.filter(
    (session) =>
      session.event.eventDate === date
  ).length;
}


// =========================================================
// CANDIDATE RANKING
// =========================================================

function rankAutomaticCandidates(
  candidates:
    readonly AutomaticSchedulingCandidate[],

  requirementSessions:
    readonly GeneratedSchedulingSession[]
): AutomaticSchedulingCandidate[] {
  return [...candidates].sort(
    (a, b) =>
      // Minimize athletes affected by soft conflicts.
      a.evaluation.summary.softConflictAthleteCount -
        b.evaluation.summary.softConflictAthleteCount ||

      // Minimize total soft conflicts.
      a.evaluation.summary.totalSoftConflicts -
        b.evaluation.summary.totalSoftConflicts ||

      // Favor preferred requirement days.
      Number(b.isPreferredDay) -
        Number(a.isPreferredDay) ||

      // Favor athlete availability preferences.
      b.evaluation.preferenceScore -
        a.evaluation.preferenceScore ||

      b.evaluation.preferredAthleteCount -
        a.evaluation.preferredAthleteCount ||

      // Spread sessions across available days.
      getSessionsOnDate(
        a.candidate.date,
        requirementSessions
      ) -
      getSessionsOnDate(
        b.candidate.date,
        requirementSessions
      ) ||

      // Stable date and time ordering.
      a.candidate.date.localeCompare(
        b.candidate.date
      ) ||

      a.candidate.startMinute -
        b.candidate.startMinute
  );
}


// =========================================================
// CREATE GENERATED SESSION
// =========================================================

function createGeneratedSession(
  requirement: ResolvedSchedulingRequirement,

  candidate: AutomaticSchedulingCandidate,

  sessionNumber: number
): GeneratedSchedulingSession {
  return {
    id:
      `${requirement.id}:${sessionNumber}`,

    requirementId:
      requirement.id,

    requirementName:
      requirement.name,

    sessionNumber,

    event: {
      title: requirement.name,

      eventType:
        requirement.eventType,

      eventDate:
        candidate.candidate.date,

      startTime:
        minutesToTime(
          candidate.candidate.startMinute
        ),

      endTime:
        minutesToTime(
          candidate.candidate.endMinute
        ),

      location:
        requirement.location ?? "",

      notes:
        requirement.notes ?? "",

      practiceGroupIds: [
        ...requirement.practiceGroupIds,
      ],
    },

    athleteIds: [
      ...candidate.athleteIds,
    ],

    athleteCount:
      candidate.athleteIds.length,

    startMinute:
      candidate.candidate.startMinute,

    endMinute:
      candidate.candidate.endMinute,

    durationMinutes:
      requirement.durationMinutes,

    priority:
      requirement.priority,

    preferenceScore:
      candidate.evaluation.preferenceScore,

    preferredAthleteCount:
      candidate.evaluation.preferredAthleteCount,

    softConflictCount:
      candidate.evaluation.summary.totalSoftConflicts,

    softConflictAthleteCount:
      candidate.evaluation.summary.softConflictAthleteCount,

    isPreferredDay:
      candidate.isPreferredDay,
  };
}


// =========================================================
// UNSCHEDULED REASON MESSAGES
// =========================================================

function getUnscheduledReasonMessage(
  reason: UnscheduledSessionReason
): string {
  switch (reason) {
    case "invalid_requirement":
      return (
        "The requirement contains invalid groups " +
        "or scheduling constraints."
      );

    case "invalid_participants":
      return (
        "The participating athletes could not " +
        "be resolved from the selected groups."
      );

    case "no_candidate_windows":
      return (
        "No session windows fit the allowed " +
        "days, duration, and time range."
      );

    case "existing_conflicts":
      return (
        "All candidate windows conflict with " +
        "classes, athlete availability, or " +
        "existing calendar events."
      );

    case "generated_session_conflicts":
      return (
        "Remaining candidate windows conflict " +
        "with other generated sessions."
      );

    case "session_constraints":
      return (
        "The remaining sessions could not satisfy " +
        "the daily session limits or minimum spacing."
      );
  }
}


// =========================================================
// CREATE UNSCHEDULED RESULT
// =========================================================

function createUnscheduledRequirement(
  requirement: ResolvedSchedulingRequirement,

  scheduledSessions: number,

  reason: UnscheduledSessionReason
): UnscheduledSchedulingRequirement {
  return {
    requirementId:
      requirement.id,

    requirementName:
      requirement.name,

    requestedSessions:
      requirement.sessionsPerWeek,

    scheduledSessions,

    unscheduledSessions:
      requirement.sessionsPerWeek -
      scheduledSessions,

    durationMinutes:
      requirement.durationMinutes,

    priority:
      requirement.priority,

    reason,

    message:
      getUnscheduledReasonMessage(reason),
  };
}


// =========================================================
// CREATE REQUIREMENT RESULT
// =========================================================

function createRequirementResult(
  requirement: ResolvedSchedulingRequirement,

  scheduledSessions: number
): SchedulingRequirementGenerationResult {
  const requestedSessions =
    requirement.sessionsPerWeek;

  return {
    requirementId:
      requirement.id,

    requirementName:
      requirement.name,

    requestedSessions,

    scheduledSessions,

    unscheduledSessions:
      requestedSessions -
      scheduledSessions,

    requestedMinutes:
      requestedSessions *
      requirement.durationMinutes,

    scheduledMinutes:
      scheduledSessions *
      requirement.durationMinutes,

    isFullyScheduled:
      scheduledSessions === requestedSessions,
  };
}


// =========================================================
// GENERATION SUMMARY
// =========================================================

function createGenerationSummary(
  requirements:
    readonly ResolvedSchedulingRequirement[],

  sessions:
    readonly GeneratedSchedulingSession[],

  requirementResults:
    readonly SchedulingRequirementGenerationResult[]
): AutomaticSchedulingSummary {
  const activeRequirements =
    requirements.filter(
      (requirement) =>
        requirement.isActive
    );

  const requestedSessions =
    requirementResults.reduce(
      (total, result) =>
        total + result.requestedSessions,
      0
    );

  const requestedMinutes =
    requirementResults.reduce(
      (total, result) =>
        total + result.requestedMinutes,
      0
    );

  const scheduledSessions =
    sessions.length;

  const scheduledMinutes =
    sessions.reduce(
      (total, session) =>
        total + session.durationMinutes,
      0
    );

  const uniqueAthleteIds =
    new Set(
      sessions.flatMap(
        (session) => session.athleteIds
      )
    );

  return {
    totalRequirements:
      requirements.length,

    activeRequirements:
      activeRequirements.length,

    inactiveRequirements:
      requirements.length -
      activeRequirements.length,

    fullyScheduledRequirements:
      requirementResults.filter(
        (result) =>
          result.isFullyScheduled
      ).length,

    partiallyScheduledRequirements:
      requirementResults.filter(
        (result) =>
          result.scheduledSessions > 0 &&
          !result.isFullyScheduled
      ).length,

    unscheduledRequirements:
      requirementResults.filter(
        (result) =>
          result.scheduledSessions === 0
      ).length,

    requestedSessions,

    scheduledSessions,

    unscheduledSessions:
      requestedSessions -
      scheduledSessions,

    requestedMinutes,

    scheduledMinutes,

    unscheduledMinutes:
      requestedMinutes -
      scheduledMinutes,

    completionPercentage:
      requestedSessions === 0
        ? 0
        : Math.round(
            (
              scheduledSessions /
              requestedSessions
            ) * 10000
          ) / 100,

    sessionsWithSoftConflicts:
      sessions.filter(
        (session) =>
          session.softConflictCount > 0
      ).length,

    totalSoftConflicts:
      sessions.reduce(
        (total, session) =>
          total + session.softConflictCount,
        0
      ),

    uniqueScheduledAthletes:
      uniqueAthleteIds.size,

    isComplete:
      requestedSessions > 0 &&
      scheduledSessions === requestedSessions,
  };
}


// =========================================================
// MAIN AUTOMATIC SCHEDULING ENGINE
// =========================================================

export function generateAutomaticSchedule(
  input: AutomaticSchedulingInput
): AutomaticSchedulingResult {
  const {
    engine,
    requirements,
  } = input;

  const generatedSessions:
    GeneratedSchedulingSession[] = [];

  const unscheduledRequirements:
    UnscheduledSchedulingRequirement[] = [];

  const requirementResults:
    SchedulingRequirementGenerationResult[] = [];

  const uniqueRequirementIds =
    new Set<string>();

  // Reject cross-team or duplicate requirements.

  for (const requirement of requirements) {
    assertRequirementScope(
      engine,
      requirement
    );

    if (
      uniqueRequirementIds.has(
        requirement.id
      )
    ) {
      throw new Error(
        "Duplicate scheduling requirement."
      );
    }

    uniqueRequirementIds.add(
      requirement.id
    );
  }

  const activeRequirements =
    requirements.filter(
      (requirement) =>
        requirement.isActive
    );

  const validRequirements:
    ResolvedSchedulingRequirement[] = [];


  // =======================================================
  // VALIDATE ACTIVE REQUIREMENTS
  // =======================================================

  for (const requirement of activeRequirements) {
    if (!isValidRequirement(requirement)) {
      unscheduledRequirements.push(
        createUnscheduledRequirement(
          requirement,
          0,
          "invalid_requirement"
        )
      );

      requirementResults.push(
        createRequirementResult(
          requirement,
          0
        )
      );

      continue;
    }

    validRequirements.push(
      requirement
    );
  }

  const orderedRequirements =
    sortRequirementsForGeneration(
      validRequirements
    );


  // =======================================================
  // PROCESS REQUIREMENTS
  // =======================================================

  for (const requirement of orderedRequirements) {
    const searchResult =
      buildRequirementCandidates(
        engine,
        requirement
      );

    const requirementSessions:
      GeneratedSchedulingSession[] = [];

    let failureReason:
      UnscheduledSessionReason | null = null;


    // =====================================================
    // HANDLE NO ELIGIBLE CANDIDATES
    // =====================================================

    if (
      searchResult.candidates.length === 0
    ) {
      if (
        searchResult.totalCandidateWindows === 0
      ) {
        failureReason =
          "no_candidate_windows";
      } else if (
        searchResult.invalidParticipantWindows > 0
      ) {
        failureReason =
          "invalid_participants";
      } else {
        failureReason =
          "existing_conflicts";
      }
    }


    // =====================================================
    // SCHEDULE REQUESTED SESSIONS
    // =====================================================

    if (!failureReason) {
      for (
        let sessionNumber = 1;

        sessionNumber <=
          requirement.sessionsPerWeek;

        sessionNumber += 1
      ) {
        // Apply daily limits and spacing.

        const constrainedCandidates =
          searchResult.candidates.filter(
            (candidate) =>
              satisfiesSessionConstraints(
                candidate,

                requirement,

                requirementSessions
              )
          );

        if (
          constrainedCandidates.length === 0
        ) {
          failureReason =
            "session_constraints";

          break;
        }

        // Reject overlaps with generated sessions
        // involving shared athletes.

        const conflictFreeCandidates =
          constrainedCandidates.filter(
            (candidate) =>
              !hasGeneratedSessionConflict(
                candidate,

                generatedSessions
              )
          );

        if (
          conflictFreeCandidates.length === 0
        ) {
          failureReason =
            "generated_session_conflicts";

          break;
        }

        // Select the highest-ranked remaining window.

        const rankedCandidates =
          rankAutomaticCandidates(
            conflictFreeCandidates,

            requirementSessions
          );

        const bestCandidate =
          rankedCandidates[0];

        if (!bestCandidate) {
          failureReason =
            "no_candidate_windows";

          break;
        }

        const generatedSession =
          createGeneratedSession(
            requirement,

            bestCandidate,

            sessionNumber
          );

        requirementSessions.push(
          generatedSession
        );

        generatedSessions.push(
          generatedSession
        );
      }
    }


    // =====================================================
    // RECORD REQUIREMENT RESULT
    // =====================================================

    requirementResults.push(
      createRequirementResult(
        requirement,

        requirementSessions.length
      )
    );

    if (
      requirementSessions.length <
      requirement.sessionsPerWeek
    ) {
      unscheduledRequirements.push(
        createUnscheduledRequirement(
          requirement,

          requirementSessions.length,

          failureReason ??
            "no_candidate_windows"
        )
      );
    }
  }


  // =======================================================
  // SORT GENERATED SESSIONS CHRONOLOGICALLY
  // =======================================================

  generatedSessions.sort(
    (a, b) =>
      a.event.eventDate.localeCompare(
        b.event.eventDate
      ) ||

      a.startMinute -
        b.startMinute ||

      a.endMinute -
        b.endMinute ||

      b.priority -
        a.priority ||

      a.requirementName.localeCompare(
        b.requirementName
      ) ||

      a.id.localeCompare(b.id)
  );


  // =======================================================
  // RETURN GENERATION RESULT
  // =======================================================

  return {
    teamId:
      engine.teamId,

    organizationId:
      engine.organizationId,

    weekStartDate:
      engine.week.startDate,

    weekEndDate:
      engine.week.endDate,

    sessions:
      generatedSessions,

    unscheduledRequirements,

    requirementResults,

    summary:
      createGenerationSummary(
        requirements,

        generatedSessions,

        requirementResults
      ),
  };
}
