import {
  scheduledEventTimeToMinutes,
  formatScheduledEventType,
  type ResolvedScheduledEvent,
  type ScheduledEventType,
} from "@repo/supabase/types/scheduled-events";

import type {
  CalendarEvent,
  CalendarWeek,
} from "./weekly-calendar";


// =========================================================
// TYPES
// =========================================================

export type ScheduledEventCalendarFilters = {
  practiceGroupId: string;
  eventType: ScheduledEventType | "all";
};

export type ScheduledEventCalendarEvent =
  CalendarEvent & {
    scheduledEventId: string;
    eventType: ScheduledEventType;
    practiceGroupIds: string[];
    athleteCount: number;
  };


// =========================================================
// DEFAULT FILTERS
// =========================================================

export const DEFAULT_SCHEDULED_EVENT_CALENDAR_FILTERS:
  ScheduledEventCalendarFilters = {
    practiceGroupId: "all",
    eventType: "all",
  };


// =========================================================
// FILTER SCHEDULED EVENTS
// =========================================================

export function filterScheduledCalendarEvents(
  events: readonly ResolvedScheduledEvent[],
  filters: ScheduledEventCalendarFilters
): ResolvedScheduledEvent[] {
  return events.filter((event) => {
    const matchesGroup =
      filters.practiceGroupId === "all" ||
      event.practiceGroupIds.includes(
        filters.practiceGroupId
      );

    const matchesType =
      filters.eventType === "all" ||
      event.eventType === filters.eventType;

    return matchesGroup && matchesType;
  });
}


// =========================================================
// CONVERT SCHEDULED EVENTS
// =========================================================

export function getScheduledEventCalendarEvents(
  events: readonly ResolvedScheduledEvent[],
  week: CalendarWeek
): ScheduledEventCalendarEvent[] {
  const dates = new Set(
    week.days.map((day) => day.date)
  );

  const calendarEvents:
    ScheduledEventCalendarEvent[] = [];

  for (const event of events) {
    if (!dates.has(event.eventDate)) {
      continue;
    }

    const startMinute =
      scheduledEventTimeToMinutes(
        event.startTime
      );

    const endMinute =
      scheduledEventTimeToMinutes(
        event.endTime
      );

    if (
      !Number.isFinite(startMinute) ||
      !Number.isFinite(endMinute) ||
      startMinute < 0 ||
      endMinute > 1440 ||
      endMinute <= startMinute
    ) {
      continue;
    }

    calendarEvents.push({
      id: event.id,

      sourceId: event.id,

      groupId: event.id,

      scheduledEventId: event.id,

      date: event.eventDate,

      title: event.title,

      subtitle: formatScheduledEventType(
        event.eventType
      ),

      location: event.location,

      startTime: event.startTime,
      endTime: event.endTime,

      startMinute,
      endMinute,

      category: event.eventType,

      eventType: event.eventType,

      practiceGroupIds: [
        ...event.practiceGroupIds,
      ],

      athleteCount: event.athleteCount,
    });
  }

  return calendarEvents.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startMinute - b.startMinute ||
      a.endMinute - b.endMinute ||
      a.id.localeCompare(b.id)
  );
}


// =========================================================
// DAILY SCHEDULE SUMMARY
// =========================================================

export function getScheduledCalendarDaySummary(
  events: readonly ResolvedScheduledEvent[],
  date: string
) {
  const dayEvents = events.filter(
    (event) => event.eventDate === date
  );

  const athleteIds = new Set<string>();

  let totalScheduledMinutes = 0;

  for (const event of dayEvents) {
    totalScheduledMinutes +=
      scheduledEventTimeToMinutes(
        event.endTime
      ) -
      scheduledEventTimeToMinutes(
        event.startTime
      );

    for (const athlete of event.athletes) {
      athleteIds.add(athlete.id);
    }
  }

  return {
    date,

    totalEvents: dayEvents.length,

    totalScheduledMinutes,

    uniqueAthletes: athleteIds.size,
  };
}


// =========================================================
// CALENDAR FILTER DETECTION
// =========================================================

export function hasScheduledCalendarFilters(
  filters: ScheduledEventCalendarFilters
): boolean {
  return (
    filters.practiceGroupId !== "all" ||
    filters.eventType !== "all"
  );
}