import {
  getAvailabilityOccurrencesForDate,
} from "@repo/supabase/types/athlete-availability";

import type {
  AthleteAvailability,
  AvailabilityPriority,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  getClassCalendarEvents,
  getOccupiedCalendarMinutes,
} from "./weekly-calendar";

import type {
  CalendarEvent,
  CalendarWeek,
} from "./weekly-calendar";


// =========================================================
// COMMITMENT CATEGORIES
// =========================================================

export const COMMITMENT_CATEGORIES = [
  "academic",
  "unavailable",
  "preferred",
  "avoid",
] as const;

export type CommitmentCategory =
  (typeof COMMITMENT_CATEGORIES)[number];


// =========================================================
// COMMITMENT EVENT
// =========================================================

export type AthleteCommitmentEvent = CalendarEvent & {
  category: CommitmentCategory;

  isHardConstraint: boolean;

  priority: AvailabilityPriority | null;

  isAllDay: boolean;
};


// =========================================================
// CALENDAR FILTERS
// =========================================================

export type CommitmentCalendarFilters = {
  academic: boolean;

  unavailable: boolean;

  preferred: boolean;

  avoid: boolean;
};

export const DEFAULT_COMMITMENT_FILTERS:
  CommitmentCalendarFilters = {

    academic: true,

    unavailable: true,

    preferred: true,

    avoid: true,

  };


// =========================================================
// COMMITMENT SUMMARY
// =========================================================

export type AthleteCommitmentSummary = {
  totalEvents: number;

  academicEvents: number;

  unavailableEvents: number;

  preferredEvents: number;

  avoidEvents: number;

  hardConstraintEvents: number;

  softPreferenceEvents: number;

  academicMinutes: number;

  unavailableMinutes: number;

  preferredMinutes: number;

  avoidMinutes: number;

  totalBlockedMinutes: number;

  overlappingBlockedMinutes: number;

  allDayEvents: number;

  daysWithCommitments: number;

  daysWithHardConstraints: number;
};


// =========================================================
// INTERVAL EVALUATION
// =========================================================

export type CommitmentIntervalEvaluation = {
  date: string;

  startMinute: number;

  endMinute: number;

  isBlocked: boolean;

  hasAcademicConflict: boolean;

  hasUnavailableConflict: boolean;

  hasPreferredTime: boolean;

  hasAvoidTime: boolean;

  hardConstraints: AthleteCommitmentEvent[];

  preferredEvents: AthleteCommitmentEvent[];

  avoidEvents: AthleteCommitmentEvent[];

  overlappingEvents: AthleteCommitmentEvent[];
};


// =========================================================
// CATEGORY LABELS
// =========================================================

export const COMMITMENT_CATEGORY_LABELS:
  Record<CommitmentCategory, string> = {

    academic: "Academic class",

    unavailable: "Unavailable",

    preferred: "Preferred",

    avoid: "Avoid",

  };


// =========================================================
// MINUTE TO CALENDAR TIME
// =========================================================

function minuteToCalendarTime(
  minute: number
): string {

  const totalSeconds =
    Math.round(minute * 60);

  const hours =
    Math.floor(totalSeconds / 3600);

  const minutes =
    Math.floor(
      (totalSeconds % 3600) / 60
    );

  const seconds =
    totalSeconds % 60;

  return [
    hours,
    minutes,
    seconds,
  ]
    .map((value) =>
      String(value).padStart(2, "0")
    )
    .join(":");

}


// =========================================================
// ACADEMIC COMMITMENT EVENTS
// =========================================================

export function getAcademicCommitmentEvents(
  meetings: ClassCalendarMeeting[],
  week: CalendarWeek
): AthleteCommitmentEvent[] {

  return getClassCalendarEvents(
    meetings,
    week
  ).map((event) => ({

    ...event,

    category: "academic",

    isHardConstraint: true,

    priority: null,

    isAllDay: false,

  }));

}


// =========================================================
// AVAILABILITY COMMITMENT EVENTS
// =========================================================

export function getAvailabilityCommitmentEvents(
  availability: AthleteAvailability[],
  week: CalendarWeek
): AthleteCommitmentEvent[] {

  const events: AthleteCommitmentEvent[] = [];

  for (const day of week.days) {

    const occurrences =
      getAvailabilityOccurrencesForDate(
        availability,
        day.date
      );

    for (const occurrence of occurrences) {

      events.push({

        id: `availability:${occurrence.id}`,

        sourceId: occurrence.availabilityId,

        groupId: occurrence.availabilityId,

        date: occurrence.date,

        title: occurrence.title,

        subtitle:
          COMMITMENT_CATEGORY_LABELS[
            occurrence.availabilityType
          ],

        location: null,

        startTime: minuteToCalendarTime(
          occurrence.startMinute
        ),

        endTime: minuteToCalendarTime(
          occurrence.endMinute
        ),

        startMinute: occurrence.startMinute,

        endMinute: occurrence.endMinute,

        category: occurrence.availabilityType,

        isHardConstraint:
          occurrence.availabilityType ===
          "unavailable",

        priority:
          occurrence.availabilityType ===
          "unavailable"

            ? null

            : occurrence.priority,

        isAllDay: occurrence.isAllDay,

      });

    }

  }

  return events;

}


// =========================================================
// SORT COMMITMENT EVENTS
// =========================================================

export function sortCommitmentEvents(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentEvent[] {

  return [...events].sort(
    (first, second) => {

      return (

        first.date.localeCompare(
          second.date
        ) ||

        first.startMinute -
          second.startMinute ||

        Number(second.isHardConstraint) -
          Number(first.isHardConstraint) ||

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
  );

}


// =========================================================
// COMBINED COMMITMENT EVENTS
// =========================================================

export function getAthleteCommitmentEvents(
  meetings: ClassCalendarMeeting[],
  availability: AthleteAvailability[],
  week: CalendarWeek
): AthleteCommitmentEvent[] {

  const academicEvents =
    getAcademicCommitmentEvents(
      meetings,
      week
    );

  const availabilityEvents =
    getAvailabilityCommitmentEvents(
      availability,
      week
    );

  return sortCommitmentEvents([

    ...academicEvents,

    ...availabilityEvents,

  ]);

}


// =========================================================
// FILTER COMMITMENT EVENTS
// =========================================================

export function filterCommitmentEvents(
  events: AthleteCommitmentEvent[],
  filters: CommitmentCalendarFilters
): AthleteCommitmentEvent[] {

  return events.filter(
    (event) => filters[event.category]
  );

}


// =========================================================
// HARD AND SOFT CONSTRAINTS
// =========================================================

export function getHardConstraintEvents(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentEvent[] {

  return events.filter(
    (event) => event.isHardConstraint
  );

}

export function getSoftPreferenceEvents(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentEvent[] {

  return events.filter(
    (event) => !event.isHardConstraint
  );

}


// =========================================================
// ALL-DAY AND TIMED EVENTS
// =========================================================

export function getAllDayCommitmentEvents(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentEvent[] {

  return events.filter(
    (event) => event.isAllDay
  );

}

export function getTimedCommitmentEvents(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentEvent[] {

  return events.filter(
    (event) => !event.isAllDay
  );

}


// =========================================================
// COMMITMENT DURATION
// =========================================================

export function getCommitmentDuration(
  event: AthleteCommitmentEvent
): number {

  return Math.max(
    0,
    event.endMinute -
      event.startMinute
  );

}

export function getTotalCommitmentMinutes(
  events: AthleteCommitmentEvent[]
): number {

  return events.reduce(

    (total, event) =>

      total + getCommitmentDuration(event),

    0

  );

}


// =========================================================
// COMMITMENT SUMMARY
// =========================================================

export function getAthleteCommitmentSummary(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentSummary {

  const academicEvents = events.filter(
    (event) => event.category === "academic"
  );

  const unavailableEvents = events.filter(
    (event) => event.category === "unavailable"
  );

  const preferredEvents = events.filter(
    (event) => event.category === "preferred"
  );

  const avoidEvents = events.filter(
    (event) => event.category === "avoid"
  );

  const hardConstraints =
    getHardConstraintEvents(events);

  const softPreferences =
    getSoftPreferenceEvents(events);

  const totalHardConstraintMinutes =
    getTotalCommitmentMinutes(
      hardConstraints
    );

  const totalBlockedMinutes =
    getOccupiedCalendarMinutes(
      hardConstraints
    );

  return {

    totalEvents: events.length,

    academicEvents: academicEvents.length,

    unavailableEvents: unavailableEvents.length,

    preferredEvents: preferredEvents.length,

    avoidEvents: avoidEvents.length,

    hardConstraintEvents: hardConstraints.length,

    softPreferenceEvents: softPreferences.length,

    academicMinutes:
      getTotalCommitmentMinutes(
        academicEvents
      ),

    unavailableMinutes:
      getTotalCommitmentMinutes(
        unavailableEvents
      ),

    preferredMinutes:
      getTotalCommitmentMinutes(
        preferredEvents
      ),

    avoidMinutes:
      getTotalCommitmentMinutes(
        avoidEvents
      ),

    totalBlockedMinutes,

    overlappingBlockedMinutes:
      Math.max(
        0,
        totalHardConstraintMinutes -
          totalBlockedMinutes
      ),

    allDayEvents:
      getAllDayCommitmentEvents(
        events
      ).length,

    daysWithCommitments:
      new Set(
        events.map((event) => event.date)
      ).size,

    daysWithHardConstraints:
      new Set(
        hardConstraints.map(
          (event) => event.date
        )
      ).size,

  };

}


// =========================================================
// INTERVAL OVERLAP
// =========================================================

export function doCommitmentIntervalsOverlap(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number
): boolean {

  return (

    firstStart < firstEnd &&

    secondStart < secondEnd &&

    firstStart < secondEnd &&

    secondStart < firstEnd

  );

}


// =========================================================
// EVALUATE SCHEDULING INTERVAL
// =========================================================

export function evaluateCommitmentInterval(
  events: AthleteCommitmentEvent[],
  date: string,
  startMinute: number,
  endMinute: number
): CommitmentIntervalEvaluation {

  if (

    !Number.isFinite(startMinute) ||

    !Number.isFinite(endMinute) ||

    startMinute < 0 ||

    endMinute > 1440 ||

    startMinute >= endMinute

  ) {

    throw new Error(
      "Invalid commitment evaluation interval."
    );

  }

  const overlappingEvents = events.filter(
    (event) =>

      event.date === date &&

      doCommitmentIntervalsOverlap(

        event.startMinute,

        event.endMinute,

        startMinute,

        endMinute

      )
  );

  const hardConstraints =
    getHardConstraintEvents(
      overlappingEvents
    );

  const preferredEvents =
    overlappingEvents.filter(
      (event) => event.category === "preferred"
    );

  const avoidEvents =
    overlappingEvents.filter(
      (event) => event.category === "avoid"
    );

  return {

    date,

    startMinute,

    endMinute,

    isBlocked:
      hardConstraints.length > 0,

    hasAcademicConflict:
      hardConstraints.some(
        (event) => event.category === "academic"
      ),

    hasUnavailableConflict:
      hardConstraints.some(
        (event) => event.category === "unavailable"
      ),

    hasPreferredTime:
      preferredEvents.length > 0,

    hasAvoidTime:
      avoidEvents.length > 0,

    hardConstraints,

    preferredEvents,

    avoidEvents,

    overlappingEvents,

  };

}


// =========================================================
// GROUP COMMITMENTS BY DATE
// =========================================================

export function groupCommitmentEventsByDate(
  events: AthleteCommitmentEvent[]
): Map<string, AthleteCommitmentEvent[]> {

  const groupedEvents =
    new Map<string, AthleteCommitmentEvent[]>();

  for (const event of sortCommitmentEvents(events)) {

    const existingEvents =
      groupedEvents.get(event.date) ?? [];

    existingEvents.push(event);

    groupedEvents.set(
      event.date,
      existingEvents
    );

  }

  return groupedEvents;

}