import type { Database } from "../database.types";

import type {
  PracticeGroup,
  ResolvedPracticeGroup,
} from "./practice-groups";

import type { RosterAthlete } from "./athletes";


// =========================================================
// DATABASE TYPES
// =========================================================

export type ScheduledEventRow =
  Database["synq"]["Tables"]["scheduled_events"]["Row"];

export type ScheduledEventGroupRow =
  Database["synq"]["Tables"]["scheduled_event_groups"]["Row"];


// =========================================================
// EVENT TYPES
// =========================================================

export const SCHEDULED_EVENT_TYPES = [
  {
    value: "practice",
    label: "Practice",
    color: "#17452E",
  },
  {
    value: "individual",
    label: "Individual session",
    color: "#0D9488",
  },
  {
    value: "bullpen",
    label: "Bullpen",
    color: "#2563EB",
  },
  {
    value: "lift",
    label: "Lift",
    color: "#9333EA",
  },
  {
    value: "meeting",
    label: "Meeting",
    color: "#D97706",
  },
  {
    value: "game",
    label: "Game",
    color: "#DC2626",
  },
  {
    value: "other",
    label: "Other",
    color: "#64748B",
  },
] as const;

export type ScheduledEventType =
  (typeof SCHEDULED_EVENT_TYPES)[number]["value"];

export const DEFAULT_SCHEDULED_EVENT_TYPE:
  ScheduledEventType = "practice";

export const DEFAULT_SCHEDULED_EVENT_DURATION = 60;


// =========================================================
// SCHEDULED EVENT
// =========================================================

export type ScheduledEvent = {
  id: string;

  teamId: string;
  organizationId: string;

  title: string;
  eventType: ScheduledEventType;

  eventDate: string;
  startTime: string;
  endTime: string;

  location: string | null;
  notes: string | null;

  practiceGroupIds: string[];

  createdAt: string;
  updatedAt: string;
};


// =========================================================
// RESOLVED SCHEDULED EVENT
// =========================================================

export type ResolvedScheduledEvent =
  ScheduledEvent & {
    practiceGroups: ResolvedPracticeGroup[];

    athletes: RosterAthlete[];

    athleteCount: number;
    practiceGroupCount: number;

    inactivePracticeGroupIds: string[];
    unresolvedPracticeGroupIds: string[];

    hasInactivePracticeGroups: boolean;
    hasUnresolvedPracticeGroups: boolean;
    hasParticipants: boolean;
  };


// =========================================================
// CREATE AND UPDATE INPUTS
// =========================================================

export type CreateScheduledEventInput = {
  title: string;
  eventType: ScheduledEventType;

  eventDate: string;
  startTime: string;
  endTime: string;

  location: string;
  notes: string;

  practiceGroupIds: string[];
};

export type UpdateScheduledEventInput =
  CreateScheduledEventInput & {
    scheduledEventId: string;
  };


// =========================================================
// QUERY OPTIONS
// =========================================================

export type ScheduledEventQueryOptions = {
  startDate?: string;
  endDate?: string;

  eventTypes?: readonly ScheduledEventType[];
};


// =========================================================
// SUMMARY TYPES
// =========================================================

export type ScheduledEventSummary = {
  totalEvents: number;

  totalScheduledMinutes: number;
  averageEventDuration: number;

  totalPracticeEvents: number;
  totalIndividualEvents: number;
  totalBullpenEvents: number;
  totalLiftEvents: number;
  totalMeetingEvents: number;
  totalGameEvents: number;
  totalOtherEvents: number;

  uniqueAthletes: number;

  eventsWithoutParticipants: number;
  eventsWithInactiveGroups: number;
  eventsWithUnresolvedGroups: number;
};


// =========================================================
// EVENT TYPE UTILITIES
// =========================================================

export function isScheduledEventType(
  value: unknown
): value is ScheduledEventType {
  return SCHEDULED_EVENT_TYPES.some(
    (eventType) => eventType.value === value
  );
}


export function getScheduledEventTypeDefinition(
  eventType: ScheduledEventType
) {
  return (
    SCHEDULED_EVENT_TYPES.find(
      (definition) =>
        definition.value === eventType
    ) ?? SCHEDULED_EVENT_TYPES[0]
  );
}


export function formatScheduledEventType(
  eventType: ScheduledEventType
): string {
  return getScheduledEventTypeDefinition(
    eventType
  ).label;
}


export function getScheduledEventColor(
  eventType: ScheduledEventType
): string {
  return getScheduledEventTypeDefinition(
    eventType
  ).color;
}


// =========================================================
// TIME UTILITIES
// =========================================================

export function scheduledEventTimeToSeconds(
  time: string
): number {
  const match = time.match(
    /^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/
  );

  if (!match) {
    throw new Error(
      `Invalid scheduled event time: ${time}`
    );
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);

  const fractionalSeconds = match[4]
    ? Number(`0.${match[4]}`)
    : 0;

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    throw new Error(
      `Invalid scheduled event time: ${time}`
    );
  }

  return (
    hours * 3600 +
    minutes * 60 +
    seconds +
    fractionalSeconds
  );
}


export function scheduledEventTimeToMinutes(
  time: string
): number {
  return scheduledEventTimeToSeconds(time) / 60;
}


export function getScheduledEventDuration(
  event: Pick<
    ScheduledEvent,
    "startTime" | "endTime"
  >
): number {
  return Math.max(
    0,
    scheduledEventTimeToMinutes(event.endTime) -
      scheduledEventTimeToMinutes(event.startTime)
  );
}


export function formatScheduledEventTime(
  time: string
): string {
  const totalMinutes = Math.floor(
    scheduledEventTimeToMinutes(time)
  );

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(
    minutes
  ).padStart(2, "0")} ${period}`;
}


export function formatScheduledEventTimeRange(
  startTime: string,
  endTime: string
): string {
  return `${formatScheduledEventTime(
    startTime
  )} – ${formatScheduledEventTime(endTime)}`;
}


export function formatScheduledEventDuration(
  durationMinutes: number
): string {
  const roundedMinutes = Math.max(
    0,
    Math.round(durationMinutes)
  );

  const hours = Math.floor(
    roundedMinutes / 60
  );

  const minutes = roundedMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (minutes === 0) {
    return `${hours} hr`;
  }

  return `${hours} hr ${minutes} min`;
}


// =========================================================
// DATABASE ROW NORMALIZATION
// =========================================================

export function normalizeScheduledEvent(
  row: ScheduledEventRow,
  practiceGroupIds: readonly string[] = []
): ScheduledEvent {
  if (!isScheduledEventType(row.event_type)) {
    throw new Error(
      `Invalid scheduled event type: ${row.event_type}`
    );
  }

  return {
    id: row.id,

    teamId: row.team_id,
    organizationId: row.organization_id,

    title: row.title,
    eventType: row.event_type,

    eventDate: row.event_date,
    startTime: row.start_time,
    endTime: row.end_time,

    location: row.location,
    notes: row.notes,

    practiceGroupIds: [
      ...new Set(practiceGroupIds),
    ],

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


// =========================================================
// GROUP ASSOCIATION UTILITIES
// =========================================================

export function groupScheduledEventAssignments(
  assignments: readonly ScheduledEventGroupRow[]
): Map<string, string[]> {
  const assignmentsByEvent =
    new Map<string, string[]>();

  for (const assignment of assignments) {
    const existing =
      assignmentsByEvent.get(
        assignment.scheduled_event_id
      ) ?? [];

    if (
      !existing.includes(
        assignment.practice_group_id
      )
    ) {
      existing.push(
        assignment.practice_group_id
      );
    }

    assignmentsByEvent.set(
      assignment.scheduled_event_id,
      existing
    );
  }

  return assignmentsByEvent;
}


export function getScheduledEventPracticeGroups<
  T extends PracticeGroup,
>(
  event: ScheduledEvent,
  groups: readonly T[]
): T[] {
  const selectedIds = new Set(
    event.practiceGroupIds
  );

  return groups
    .filter(
      (group) =>
        group.teamId === event.teamId &&
        group.organizationId ===
          event.organizationId &&
        selectedIds.has(group.id)
    )
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id)
    );
}


// =========================================================
// ATHLETE RESOLUTION
// =========================================================

export function getScheduledEventAthletes(
  groups: readonly ResolvedPracticeGroup[]
): RosterAthlete[] {
  const athletesById =
    new Map<string, RosterAthlete>();

  for (const group of groups) {
    for (const athlete of group.athletes) {
      if (!athletesById.has(athlete.id)) {
        athletesById.set(
          athlete.id,
          athlete
        );
      }
    }
  }

  return [...athletesById.values()].sort(
    (a, b) =>
      a.lastName.localeCompare(b.lastName) ||
      a.firstName.localeCompare(b.firstName) ||
      a.id.localeCompare(b.id)
  );
}


// =========================================================
// RESOLVE SCHEDULED EVENT
// =========================================================

export function resolveScheduledEvent(
  event: ScheduledEvent,
  groups: readonly ResolvedPracticeGroup[]
): ResolvedScheduledEvent {
  const practiceGroups =
    getScheduledEventPracticeGroups(
      event,
      groups
    );

  const resolvedGroupIds = new Set(
    practiceGroups.map(
      (group) => group.id
    )
  );

  const inactivePracticeGroupIds =
    practiceGroups
      .filter((group) => !group.isActive)
      .map((group) => group.id);

  const unresolvedPracticeGroupIds = [
    ...new Set(event.practiceGroupIds),
  ].filter(
    (groupId) =>
      !resolvedGroupIds.has(groupId)
  );

  const athletes = getScheduledEventAthletes(
    practiceGroups
  );

  return {
    ...event,

    practiceGroups,
    athletes,

    athleteCount: athletes.length,

    practiceGroupCount:
      practiceGroups.length,

    inactivePracticeGroupIds,
    unresolvedPracticeGroupIds,

    hasInactivePracticeGroups:
      inactivePracticeGroupIds.length > 0,

    hasUnresolvedPracticeGroups:
      unresolvedPracticeGroupIds.length > 0,

    hasParticipants:
      athletes.length > 0,
  };
}


export function resolveScheduledEvents(
  events: readonly ScheduledEvent[],
  groups: readonly ResolvedPracticeGroup[]
): ResolvedScheduledEvent[] {
  return sortScheduledEvents(
    events.map((event) =>
      resolveScheduledEvent(
        event,
        groups
      )
    )
  );
}


// =========================================================
// EVENT SORTING
// =========================================================

export function sortScheduledEvents<
  T extends ScheduledEvent,
>(
  events: readonly T[]
): T[] {
  return [...events].sort(
    (a, b) =>
      a.eventDate.localeCompare(
        b.eventDate
      ) ||
      scheduledEventTimeToSeconds(
        a.startTime
      ) -
        scheduledEventTimeToSeconds(
          b.startTime
        ) ||
      scheduledEventTimeToSeconds(
        a.endTime
      ) -
        scheduledEventTimeToSeconds(
          b.endTime
        ) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id)
  );
}


// =========================================================
// EVENT FILTERING
// =========================================================

export function getScheduledEventsForDate<
  T extends ScheduledEvent,
>(
  events: readonly T[],
  date: string
): T[] {
  return sortScheduledEvents(
    events.filter(
      (event) => event.eventDate === date
    )
  );
}


export function getScheduledEventsForDateRange<
  T extends ScheduledEvent,
>(
  events: readonly T[],
  startDate: string,
  endDate: string
): T[] {
  return sortScheduledEvents(
    events.filter(
      (event) =>
        event.eventDate >= startDate &&
        event.eventDate <= endDate
    )
  );
}


export function getScheduledEventsForGroup<
  T extends ScheduledEvent,
>(
  events: readonly T[],
  practiceGroupId: string
): T[] {
  return sortScheduledEvents(
    events.filter(
      (event) =>
        event.practiceGroupIds.includes(
          practiceGroupId
        )
    )
  );
}


export function getScheduledEventsForAthlete(
  events: readonly ResolvedScheduledEvent[],
  teamAthleteId: string
): ResolvedScheduledEvent[] {
  return sortScheduledEvents(
    events.filter((event) =>
      event.athletes.some(
        (athlete) =>
          athlete.id === teamAthleteId
      )
    )
  );
}


// =========================================================
// GROUP EVENTS BY DATE
// =========================================================

export function groupScheduledEventsByDate<
  T extends ScheduledEvent,
>(
  events: readonly T[]
): Map<string, T[]> {
  const eventsByDate =
    new Map<string, T[]>();

  for (const event of sortScheduledEvents(events)) {
    const existing =
      eventsByDate.get(
        event.eventDate
      ) ?? [];

    existing.push(event);

    eventsByDate.set(
      event.eventDate,
      existing
    );
  }

  return eventsByDate;
}


// =========================================================
// SCHEDULE SUMMARY
// =========================================================

export function getScheduledEventSummary(
  events: readonly ResolvedScheduledEvent[]
): ScheduledEventSummary {
  const uniqueAthleteIds = new Set<string>();

  const eventCounts: Record<
    ScheduledEventType,
    number
  > = {
    practice: 0,
    individual: 0,
    bullpen: 0,
    lift: 0,
    meeting: 0,
    game: 0,
    other: 0,
  };

  let totalScheduledMinutes = 0;

  let eventsWithoutParticipants = 0;
  let eventsWithInactiveGroups = 0;
  let eventsWithUnresolvedGroups = 0;

  for (const event of events) {
    eventCounts[event.eventType] += 1;

    totalScheduledMinutes +=
      getScheduledEventDuration(event);

    if (!event.hasParticipants) {
      eventsWithoutParticipants += 1;
    }

    if (event.hasInactivePracticeGroups) {
      eventsWithInactiveGroups += 1;
    }

    if (event.hasUnresolvedPracticeGroups) {
      eventsWithUnresolvedGroups += 1;
    }

    for (const athlete of event.athletes) {
      uniqueAthleteIds.add(athlete.id);
    }
  }

  return {
    totalEvents: events.length,

    totalScheduledMinutes,

    averageEventDuration:
      events.length > 0
        ? totalScheduledMinutes /
          events.length
        : 0,

    totalPracticeEvents:
      eventCounts.practice,

    totalIndividualEvents:
      eventCounts.individual,

    totalBullpenEvents:
      eventCounts.bullpen,

    totalLiftEvents:
      eventCounts.lift,

    totalMeetingEvents:
      eventCounts.meeting,

    totalGameEvents:
      eventCounts.game,

    totalOtherEvents:
      eventCounts.other,

    uniqueAthletes:
      uniqueAthleteIds.size,

    eventsWithoutParticipants,
    eventsWithInactiveGroups,
    eventsWithUnresolvedGroups,
  };
}