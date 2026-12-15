import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  scheduledEventTimeToMinutes,
  type ResolvedScheduledEvent,
} from "@repo/supabase/types/scheduled-events";

import {
  assertValidSchedulingWindow,
  createSchedulingConflict,
  doSchedulingWindowsOverlap,
  getUniqueSchedulingAthletes,
  getUniqueSchedulingConflicts,
  type SchedulingCandidate,
  type SchedulingWindow,
  type SchedulingConflict,
  type SchedulingConflictSource,
} from "./scheduling-conflicts";


// =========================================================
// TYPES
// =========================================================

export type SchedulingEventIndexInput = {
  teamId: string;

  organizationId: string;

  events: readonly ResolvedScheduledEvent[];
};


export type IndexedScheduledEvent = {
  event: ResolvedScheduledEvent;

  window: SchedulingWindow;

  athleteIds: Set<string>;
};


export type SchedulingEventIndex = {
  teamId: string;

  organizationId: string;

  events: IndexedScheduledEvent[];

  eventsByDate:
    Map<string, IndexedScheduledEvent[]>;

  eventsByAthlete:
    Map<string, IndexedScheduledEvent[]>;
};


export type OverlappingScheduledEvent = {
  event: ResolvedScheduledEvent;

  sharedAthletes: RosterAthlete[];

  sharedAthleteCount: number;

  conflicts: SchedulingConflict[];
};


export type SchedulingEventConflictEvaluation = {
  candidate: SchedulingCandidate;

  athletes: RosterAthlete[];

  conflicts: SchedulingConflict[];

  overlappingEvents:
    OverlappingScheduledEvent[];

  affectedAthletes: RosterAthlete[];

  unaffectedAthletes: RosterAthlete[];

  totalAthletes: number;

  totalConflicts: number;

  overlappingEventCount: number;

  affectedAthleteCount: number;

  unaffectedAthleteCount: number;

  hasParticipants: boolean;

  hasConflicts: boolean;

  isConflictFree: boolean;
};


// =========================================================
// CONVERT SCHEDULED EVENT TO WINDOW
// =========================================================

export function getScheduledEventWindow(
  event: Pick<
    ResolvedScheduledEvent,
    "eventDate" | "startTime" | "endTime"
  >
): SchedulingWindow {
  const window: SchedulingWindow = {
    date: event.eventDate,

    startMinute:
      scheduledEventTimeToMinutes(
        event.startTime
      ),

    endMinute:
      scheduledEventTimeToMinutes(
        event.endTime
      ),
  };

  assertValidSchedulingWindow(window);

  return window;
}


// =========================================================
// CONVERT EVENT TO CONFLICT SOURCE
// =========================================================

export function getScheduledEventConflictSource(
  event: ResolvedScheduledEvent
): SchedulingConflictSource {
  const window =
    getScheduledEventWindow(event);

  return {
    id: event.id,

    title: event.title,

    date: window.date,

    startMinute: window.startMinute,

    endMinute: window.endMinute,

    location: event.location ?? null,

    isAllDay: false,

    priority: null,
  };
}


// =========================================================
// SORT INDEXED EVENTS
// =========================================================

function sortIndexedScheduledEvents(
  events: readonly IndexedScheduledEvent[]
): IndexedScheduledEvent[] {
  return [...events].sort(
    (a, b) =>
      a.window.date.localeCompare(
        b.window.date
      ) ||

      a.window.startMinute -
        b.window.startMinute ||

      a.window.endMinute -
        b.window.endMinute ||

      a.event.id.localeCompare(
        b.event.id
      )
  );
}


// =========================================================
// BUILD SCHEDULED EVENT INDEX
// =========================================================

export function buildSchedulingEventIndex(
  input: SchedulingEventIndexInput
): SchedulingEventIndex {
  const {
    teamId,
    organizationId,
  } = input;

  const indexedEvents:
    IndexedScheduledEvent[] = [];

  const seenEventIds =
    new Set<string>();

  for (const event of input.events) {
    if (
      event.teamId !== teamId ||
      event.organizationId !== organizationId
    ) {
      continue;
    }

    if (seenEventIds.has(event.id)) {
      continue;
    }

    seenEventIds.add(event.id);

    const athletes =
      getUniqueSchedulingAthletes(
        event.athletes.filter(
          (athlete) =>
            athlete.teamId === teamId &&
            athlete.organizationId ===
              organizationId
        )
      );

    indexedEvents.push({
      event,

      window:
        getScheduledEventWindow(event),

      athleteIds: new Set(
        athletes.map(
          (athlete) => athlete.id
        )
      ),
    });
  }

  const events =
    sortIndexedScheduledEvents(
      indexedEvents
    );

  const eventsByDate =
    new Map<
      string,
      IndexedScheduledEvent[]
    >();

  const eventsByAthlete =
    new Map<
      string,
      IndexedScheduledEvent[]
    >();

  for (const indexedEvent of events) {
    const date =
      indexedEvent.window.date;

    const dateEvents =
      eventsByDate.get(date) ?? [];

    dateEvents.push(indexedEvent);

    eventsByDate.set(
      date,
      dateEvents
    );

    for (
      const athleteId of
      indexedEvent.athleteIds
    ) {
      const athleteEvents =
        eventsByAthlete.get(
          athleteId
        ) ?? [];

      athleteEvents.push(
        indexedEvent
      );

      eventsByAthlete.set(
        athleteId,
        athleteEvents
      );
    }
  }

  return {
    teamId,

    organizationId,

    events,

    eventsByDate,

    eventsByAthlete,
  };
}


// =========================================================
// VALIDATE CANDIDATE SCOPE
// =========================================================

function assertSchedulingEventIndexScope(
  index: SchedulingEventIndex,
  candidate: SchedulingCandidate
): void {
  if (
    index.teamId !== candidate.teamId ||
    index.organizationId !==
      candidate.organizationId
  ) {
    throw new Error(
      "The scheduling candidate does not " +
      "belong to the indexed team."
    );
  }

  assertValidSchedulingWindow(
    candidate
  );
}


// =========================================================
// GET OVERLAPPING TIME WINDOWS
// =========================================================

export function getOverlappingIndexedScheduledEvents(
  index: SchedulingEventIndex,
  candidate: SchedulingCandidate
): IndexedScheduledEvent[] {
  assertSchedulingEventIndexScope(
    index,
    candidate
  );

  const dateEvents =
    index.eventsByDate.get(
      candidate.date
    ) ?? [];

  const overlappingEvents:
    IndexedScheduledEvent[] = [];

  for (const indexedEvent of dateEvents) {
    if (
      indexedEvent.event.id ===
      candidate.excludedScheduledEventId
    ) {
      continue;
    }

    // Events are sorted by start time.
    // No later event can overlap once its
    // start time reaches the candidate end.

    if (
      indexedEvent.window.startMinute >=
      candidate.endMinute
    ) {
      break;
    }

    if (
      doSchedulingWindowsOverlap(
        candidate,
        indexedEvent.window
      )
    ) {
      overlappingEvents.push(
        indexedEvent
      );
    }
  }

  return overlappingEvents;
}


// =========================================================
// GET SHARED PARTICIPATING ATHLETES
// =========================================================

export function getSharedScheduledEventAthletes(
  athletes: readonly RosterAthlete[],
  indexedEvent: IndexedScheduledEvent
): RosterAthlete[] {
  return getUniqueSchedulingAthletes(
    athletes.filter(
      (athlete) =>
        athlete.teamId ===
          indexedEvent.event.teamId &&

        athlete.organizationId ===
          indexedEvent.event.organizationId &&

        indexedEvent.athleteIds.has(
          athlete.id
        )
    )
  );
}


// =========================================================
// DETECT INDIVIDUAL ATHLETE EVENT CONFLICT
// =========================================================

export function detectAthleteScheduledEventConflict(
  athlete: RosterAthlete,
  indexedEvent: IndexedScheduledEvent,
  candidate: SchedulingCandidate
): SchedulingConflict | null {
  if (
    indexedEvent.event.teamId !==
      candidate.teamId ||

    indexedEvent.event.organizationId !==
      candidate.organizationId ||

    athlete.teamId !==
      candidate.teamId ||

    athlete.organizationId !==
      candidate.organizationId
  ) {
    return null;
  }

  if (
    indexedEvent.event.id ===
    candidate.excludedScheduledEventId
  ) {
    return null;
  }

  if (
    !indexedEvent.athleteIds.has(
      athlete.id
    )
  ) {
    return null;
  }

  return createSchedulingConflict({
    type: "scheduled_event",

    athlete,

    source:
      getScheduledEventConflictSource(
        indexedEvent.event
      ),

    candidateWindow: candidate,
  });
}


// =========================================================
// GET INDIVIDUAL ATHLETE EVENT CONFLICTS
// =========================================================

export function getAthleteScheduledEventConflicts(
  index: SchedulingEventIndex,
  athlete: RosterAthlete,
  candidate: SchedulingCandidate
): SchedulingConflict[] {
  assertSchedulingEventIndexScope(
    index,
    candidate
  );

  if (
    athlete.teamId !== candidate.teamId ||
    athlete.organizationId !==
      candidate.organizationId
  ) {
    return [];
  }

  const athleteEvents =
    index.eventsByAthlete.get(
      athlete.id
    ) ?? [];

  const conflicts:
    SchedulingConflict[] = [];

  for (const indexedEvent of athleteEvents) {
    if (
      indexedEvent.window.date !==
      candidate.date
    ) {
      continue;
    }

    const conflict =
      detectAthleteScheduledEventConflict(
        athlete,
        indexedEvent,
        candidate
      );

    if (conflict) {
      conflicts.push(conflict);
    }
  }

  return getUniqueSchedulingConflicts(
    conflicts
  );
}


// =========================================================
// EVALUATE OVERLAPPING SCHEDULED EVENT
// =========================================================

export function evaluateOverlappingScheduledEvent(
  indexedEvent: IndexedScheduledEvent,
  candidate: SchedulingCandidate,
  athletes: readonly RosterAthlete[]
): OverlappingScheduledEvent | null {
  if (
    indexedEvent.event.teamId !==
      candidate.teamId ||

    indexedEvent.event.organizationId !==
      candidate.organizationId
  ) {
    return null;
  }

  if (
    indexedEvent.event.id ===
    candidate.excludedScheduledEventId
  ) {
    return null;
  }

  if (
    !doSchedulingWindowsOverlap(
      candidate,
      indexedEvent.window
    )
  ) {
    return null;
  }

  const sharedAthletes =
    getSharedScheduledEventAthletes(
      athletes,
      indexedEvent
    );

  if (sharedAthletes.length === 0) {
    return null;
  }

  const conflicts:
    SchedulingConflict[] = [];

  for (const athlete of sharedAthletes) {
    const conflict =
      detectAthleteScheduledEventConflict(
        athlete,
        indexedEvent,
        candidate
      );

    if (conflict) {
      conflicts.push(conflict);
    }
  }

  const uniqueConflicts =
    getUniqueSchedulingConflicts(
      conflicts
    );

  if (uniqueConflicts.length === 0) {
    return null;
  }

  return {
    event: indexedEvent.event,

    sharedAthletes,

    sharedAthleteCount:
      sharedAthletes.length,

    conflicts: uniqueConflicts,
  };
}


// =========================================================
// EVALUATE ALL SCHEDULED EVENT CONFLICTS
// =========================================================

export function evaluateSchedulingEventConflicts(
  index: SchedulingEventIndex,
  candidate: SchedulingCandidate,
  candidateAthletes: readonly RosterAthlete[]
): SchedulingEventConflictEvaluation {
  assertSchedulingEventIndexScope(
    index,
    candidate
  );

  const athletes =
    getUniqueSchedulingAthletes(
      candidateAthletes.filter(
        (athlete) =>
          athlete.teamId ===
            candidate.teamId &&

          athlete.organizationId ===
            candidate.organizationId
      )
    );

  const overlappingIndexedEvents =
    getOverlappingIndexedScheduledEvents(
      index,
      candidate
    );

  const overlappingEvents:
    OverlappingScheduledEvent[] = [];

  for (
    const indexedEvent of
    overlappingIndexedEvents
  ) {
    const result =
      evaluateOverlappingScheduledEvent(
        indexedEvent,
        candidate,
        athletes
      );

    if (result) {
      overlappingEvents.push(
        result
      );
    }
  }

  const conflicts =
    getUniqueSchedulingConflicts(
      overlappingEvents.flatMap(
        (result) => result.conflicts
      )
    );

  const affectedAthleteIds =
    new Set(
      conflicts.map(
        (conflict) =>
          conflict.teamAthleteId
      )
    );

  const affectedAthletes =
    athletes.filter(
      (athlete) =>
        affectedAthleteIds.has(
          athlete.id
        )
    );

  const unaffectedAthletes =
    athletes.filter(
      (athlete) =>
        !affectedAthleteIds.has(
          athlete.id
        )
    );

  const hasParticipants =
    athletes.length > 0;

  return {
    candidate,

    athletes,

    conflicts,

    overlappingEvents,

    affectedAthletes,

    unaffectedAthletes,

    totalAthletes:
      athletes.length,

    totalConflicts:
      conflicts.length,

    overlappingEventCount:
      overlappingEvents.length,

    affectedAthleteCount:
      affectedAthletes.length,

    unaffectedAthleteCount:
      unaffectedAthletes.length,

    hasParticipants,

    hasConflicts:
      conflicts.length > 0,

    isConflictFree:
      hasParticipants &&
      conflicts.length === 0,
  };
}


// =========================================================
// CONVERT EXISTING EVENT TO CANDIDATE
// =========================================================

export function createSchedulingCandidateFromEvent(
  event: ResolvedScheduledEvent
): SchedulingCandidate {
  const window =
    getScheduledEventWindow(event);

  return {
    ...window,

    teamId: event.teamId,

    organizationId:
      event.organizationId,

    title: event.title,

    eventType: event.eventType,

    practiceGroupIds: [
      ...event.practiceGroupIds,
    ],

    excludedScheduledEventId:
      event.id,
  };
}


// =========================================================
// EVALUATE EXISTING SCHEDULED EVENT
// =========================================================

export function evaluateExistingScheduledEventConflicts(
  index: SchedulingEventIndex,
  event: ResolvedScheduledEvent
): SchedulingEventConflictEvaluation {
  const candidate =
    createSchedulingCandidateFromEvent(
      event
    );

  return evaluateSchedulingEventConflicts(
    index,
    candidate,
    event.athletes
  );
}


// =========================================================
// EVALUATE ALL EXISTING SCHEDULED EVENTS
// =========================================================

export function evaluateAllScheduledEventConflicts(
  index: SchedulingEventIndex
): Map<
  string,
  SchedulingEventConflictEvaluation
> {
  const evaluations =
    new Map<
      string,
      SchedulingEventConflictEvaluation
    >();

  for (const indexedEvent of index.events) {
    const evaluation =
      evaluateExistingScheduledEventConflicts(
        index,
        indexedEvent.event
      );

    evaluations.set(
      indexedEvent.event.id,
      evaluation
    );
  }

  return evaluations;
}