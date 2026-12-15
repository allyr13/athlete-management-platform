import {
  classTimeToSeconds,
  getISOWeekday,
  isClassMeetingOnDate,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassCalendarMeeting,
  ClassWeekday,
} from "@repo/supabase/types/class-schedules";


// =========================================================
// CONSTANTS
// =========================================================

export const CALENDAR_MINUTES_PER_DAY = 1440;

export const DEFAULT_CALENDAR_START_MINUTE = 7 * 60;

export const DEFAULT_CALENDAR_END_MINUTE = 19 * 60;

export const DEFAULT_CALENDAR_HOUR_HEIGHT = 64;

const MILLISECONDS_PER_DAY = 86_400_000;

const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}$/;


// =========================================================
// TYPES
// =========================================================

export type CalendarDay = {
  date: string;
  dayOfWeek: ClassWeekday;
  isToday: boolean;
  isWithinTerm: boolean;
};

export type CalendarWeek = {
  startDate: string;
  endDate: string;
  days: CalendarDay[];
};

export type CalendarEvent = {
  id: string;
  sourceId: string;
  groupId: string;

  date: string;

  title: string;
  subtitle: string | null;
  location: string | null;

  startTime: string;
  endTime: string;

  startMinute: number;
  endMinute: number;

  category: string;
};

export type PositionedCalendarEvent =
  CalendarEvent & {
    lane: number;
    laneCount: number;

    topPercent: number;
    heightPercent: number;

    leftPercent: number;
    widthPercent: number;

    hasOverlap: boolean;
  };

export type CalendarTimeRange = {
  startMinute: number;
  endMinute: number;
  totalMinutes: number;
};

export type CalendarHourMarker = {
  minute: number;
  label: string;
  topPercent: number;
};

export type CalendarDaySchedule = {
  day: CalendarDay;
  events: PositionedCalendarEvent[];
};

export type WeeklyCalendarSummary = {
  totalEvents: number;
  totalScheduledMinutes: number;
  totalOccupiedMinutes: number;
  overlappingEvents: number;
  daysWithEvents: number;
};


// =========================================================
// ISO DATE UTILITIES
// =========================================================

function parseISODate(
  value: string
): Date {
  if (!ISO_DATE_PATTERN.test(value)) {
    throw new Error(
      `Invalid calendar date: ${value}`
    );
  }

  const date = new Date(
    `${value}T00:00:00.000Z`
  );

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error(
      `Invalid calendar date: ${value}`
    );
  }

  return date;
}


export function addCalendarDays(
  date: string,
  days: number
): string {
  if (!Number.isInteger(days)) {
    throw new Error(
      "Calendar day offsets must be integers."
    );
  }

  const parsedDate =
    parseISODate(date);

  return new Date(
    parsedDate.getTime() +
      days * MILLISECONDS_PER_DAY
  )
    .toISOString()
    .slice(0, 10);
}


export function getCalendarWeekStart(
  date: string
): string {
  parseISODate(date);

  const weekday =
    getISOWeekday(date);

  return addCalendarDays(
    date,
    1 - weekday
  );
}


export function getCalendarWeekEnd(
  date: string
): string {
  return addCalendarDays(
    getCalendarWeekStart(date),
    6
  );
}


export function addCalendarWeeks(
  date: string,
  weeks: number
): string {
  return addCalendarDays(
    date,
    weeks * 7
  );
}


export function isCalendarDateWithinRange(
  date: string,
  startDate: string,
  endDate: string
): boolean {
  return (
    date >= startDate &&
    date <= endDate
  );
}


// =========================================================
// ACADEMIC TERM NAVIGATION
// =========================================================

export function getInitialCalendarDate(
  today: string,
  termStartDate: string,
  termEndDate: string
): string {
  if (today < termStartDate) {
    return termStartDate;
  }

  if (today > termEndDate) {
    return termEndDate;
  }

  return today;
}


export function canNavigateToPreviousWeek(
  currentDate: string,
  termStartDate: string
): boolean {
  return (
    getCalendarWeekStart(currentDate) >
    getCalendarWeekStart(termStartDate)
  );
}


export function canNavigateToNextWeek(
  currentDate: string,
  termEndDate: string
): boolean {
  return (
    getCalendarWeekStart(currentDate) <
    getCalendarWeekStart(termEndDate)
  );
}


// =========================================================
// CALENDAR WEEK
// =========================================================

export function getCalendarWeek(
  referenceDate: string,
  today: string,
  termStartDate: string,
  termEndDate: string
): CalendarWeek {
  const startDate =
    getCalendarWeekStart(referenceDate);

  const endDate =
    addCalendarDays(startDate, 6);

  const days: CalendarDay[] =
    Array.from(
      { length: 7 },
      (_, index) => {
        const date =
          addCalendarDays(
            startDate,
            index
          );

        return {
          date,

          dayOfWeek:
            getISOWeekday(date),

          isToday:
            date === today,

          isWithinTerm:
            isCalendarDateWithinRange(
              date,
              termStartDate,
              termEndDate
            ),
        };
      }
    );

  return {
    startDate,
    endDate,
    days,
  };
}


// =========================================================
// DATE FORMATTING
// =========================================================

export function formatCalendarDate(
  date: string
): string {
  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }
  ).format(
    parseISODate(date)
  );
}


export function formatCalendarWeekRange(
  startDate: string,
  endDate: string
): string {
  const start =
    parseISODate(startDate);

  const end =
    parseISODate(endDate);

  const sameYear =
    start.getUTCFullYear() ===
    end.getUTCFullYear();

  const sameMonth =
    sameYear &&
    start.getUTCMonth() ===
      end.getUTCMonth();

  const shortFormatter =
    new Intl.DateTimeFormat(
      "en-US",
      {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }
    );

  const fullFormatter =
    new Intl.DateTimeFormat(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }
    );

  if (sameMonth) {
    return (
      `${shortFormatter.format(start)}` +
      `–${end.getUTCDate()}, ` +
      `${end.getUTCFullYear()}`
    );
  }

  if (sameYear) {
    return (
      `${shortFormatter.format(start)} – ` +
      fullFormatter.format(end)
    );
  }

  return (
    `${fullFormatter.format(start)} – ` +
    fullFormatter.format(end)
  );
}


// =========================================================
// TIME FORMATTING
// =========================================================

export function formatCalendarMinute(
  minute: number
): string {
  const normalized =
    ((Math.floor(minute) % 1440) + 1440) %
    1440;

  const hour =
    Math.floor(normalized / 60);

  const minutes =
    normalized % 60;

  const period =
    hour >= 12 ? "PM" : "AM";

  const displayHour =
    hour % 12 || 12;

  if (minutes === 0) {
    return `${displayHour} ${period}`;
  }

  return (
    `${displayHour}:` +
    `${String(minutes).padStart(2, "0")} ` +
    period
  );
}


// =========================================================
// CLASS MEETING CONVERSION
// =========================================================

export function getClassCalendarEvents(
  meetings: ClassCalendarMeeting[],
  week: CalendarWeek
): CalendarEvent[] {
  const events: CalendarEvent[] = [];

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

      if (
        !Number.isFinite(startMinute) ||
        !Number.isFinite(endMinute) ||
        startMinute < 0 ||
        endMinute > CALENDAR_MINUTES_PER_DAY ||
        endMinute <= startMinute
      ) {
        continue;
      }

      events.push({
        id: `${meeting.id}:${day.date}`,

        sourceId: meeting.id,

        groupId: meeting.athleteClassId,

        date: day.date,

        title: meeting.courseName,

        subtitle: meeting.courseCode,

        location: meeting.location,

        startTime: meeting.startTime,

        endTime: meeting.endTime,

        startMinute,

        endMinute,

        category: meeting.meetingType,
      });
    }
  }

  return events.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||

      a.startMinute - b.startMinute ||

      a.endMinute - b.endMinute ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// CALENDAR TIME RANGE
// =========================================================

export function getCalendarTimeRange(
  events: CalendarEvent[],
  defaultStartMinute =
    DEFAULT_CALENDAR_START_MINUTE,
  defaultEndMinute =
    DEFAULT_CALENDAR_END_MINUTE
): CalendarTimeRange {
  if (
    !Number.isFinite(defaultStartMinute) ||
    !Number.isFinite(defaultEndMinute) ||
    defaultStartMinute < 0 ||
    defaultEndMinute > CALENDAR_MINUTES_PER_DAY ||
    defaultEndMinute <= defaultStartMinute
  ) {
    throw new Error(
      "Invalid default calendar time range."
    );
  }

  let earliest =
    defaultStartMinute;

  let latest =
    defaultEndMinute;

  for (const event of events) {
    earliest = Math.min(
      earliest,
      event.startMinute
    );

    latest = Math.max(
      latest,
      event.endMinute
    );
  }

  const startMinute =
    Math.max(
      0,
      Math.floor(earliest / 60) * 60
    );

  const endMinute =
    Math.min(
      CALENDAR_MINUTES_PER_DAY,
      Math.ceil(latest / 60) * 60
    );

  return {
    startMinute,

    endMinute,

    totalMinutes:
      endMinute - startMinute,
  };
}


// =========================================================
// CALENDAR HEIGHT
// =========================================================

export function getCalendarHeight(
  range: CalendarTimeRange,
  hourHeight =
    DEFAULT_CALENDAR_HOUR_HEIGHT
): number {
  return (
    range.totalMinutes / 60
  ) * hourHeight;
}


// =========================================================
// HOUR MARKERS
// =========================================================

export function getCalendarHourMarkers(
  range: CalendarTimeRange
): CalendarHourMarker[] {
  const markers: CalendarHourMarker[] =
    [];

  for (
    let minute = range.startMinute;
    minute <= range.endMinute;
    minute += 60
  ) {
    markers.push({
      minute,

      label:
        formatCalendarMinute(minute),

      topPercent:
        (
          (minute - range.startMinute) /
          range.totalMinutes
        ) * 100,
    });
  }

  return markers;
}


// =========================================================
// EVENT OVERLAP
// =========================================================

export function doCalendarEventsOverlap(
  first: CalendarEvent,
  second: CalendarEvent
): boolean {
  return (
    first.date === second.date &&

    first.startMinute <
      second.endMinute &&

    second.startMinute <
      first.endMinute
  );
}


// =========================================================
// OVERLAP CLUSTERS
// =========================================================

function getOverlapClusters(
  events: CalendarEvent[]
): CalendarEvent[][] {
  const sortedEvents =
    [...events].sort(
      (a, b) =>
        a.startMinute - b.startMinute ||

        b.endMinute - a.endMinute ||

        a.id.localeCompare(b.id)
    );

  const clusters: CalendarEvent[][] =
    [];

  let currentCluster: CalendarEvent[] =
    [];

  let clusterEnd = -1;

  for (const event of sortedEvents) {
    if (
      currentCluster.length > 0 &&
      event.startMinute >= clusterEnd
    ) {
      clusters.push(currentCluster);

      currentCluster = [];

      clusterEnd = -1;
    }

    currentCluster.push(event);

    clusterEnd = Math.max(
      clusterEnd,
      event.endMinute
    );
  }

  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  return clusters;
}


// =========================================================
// EVENT POSITIONING
// =========================================================

export function positionCalendarEvents(
  events: CalendarEvent[],
  range: CalendarTimeRange
): PositionedCalendarEvent[] {
  const eventsByDate =
    new Map<string, CalendarEvent[]>();

  for (const event of events) {
    const existing =
      eventsByDate.get(event.date) ?? [];

    existing.push(event);

    eventsByDate.set(
      event.date,
      existing
    );
  }

  const positionedEvents:
    PositionedCalendarEvent[] = [];

  for (
    const dayEvents
    of eventsByDate.values()
  ) {
    const clusters =
      getOverlapClusters(dayEvents);

    for (const cluster of clusters) {
      const laneEndTimes: number[] = [];

      const assignments: {
        event: CalendarEvent;
        lane: number;
      }[] = [];

      for (const event of cluster) {
        let lane =
          laneEndTimes.findIndex(
            (endMinute) =>
              endMinute <=
              event.startMinute
          );

        if (lane === -1) {
          lane = laneEndTimes.length;

          laneEndTimes.push(
            event.endMinute
          );
        } else {
          laneEndTimes[lane] =
            event.endMinute;
        }

        assignments.push({
          event,
          lane,
        });
      }

      const laneCount =
        Math.max(
          1,
          laneEndTimes.length
        );

      for (
        const { event, lane }
        of assignments
      ) {
        const topPercent =
          (
            (
              event.startMinute -
              range.startMinute
            ) /
            range.totalMinutes
          ) * 100;

        const heightPercent =
          (
            (
              event.endMinute -
              event.startMinute
            ) /
            range.totalMinutes
          ) * 100;

        const widthPercent =
          100 / laneCount;

        const leftPercent =
          lane * widthPercent;

        const hasOverlap =
          cluster.some(
            (other) =>
              other.id !== event.id &&
              doCalendarEventsOverlap(
                event,
                other
              )
          );

        positionedEvents.push({
          ...event,

          lane,

          laneCount,

          topPercent,

          heightPercent,

          leftPercent,

          widthPercent,

          hasOverlap,
        });
      }
    }
  }

  return positionedEvents.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||

      a.startMinute - b.startMinute ||

      a.lane - b.lane ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// DAILY CALENDAR SCHEDULES
// =========================================================

export function getCalendarDaySchedules(
  week: CalendarWeek,
  events: PositionedCalendarEvent[]
): CalendarDaySchedule[] {
  const eventsByDate =
    new Map<
      string,
      PositionedCalendarEvent[]
    >();

  for (const event of events) {
    const existing =
      eventsByDate.get(event.date) ?? [];

    existing.push(event);

    eventsByDate.set(
      event.date,
      existing
    );
  }

  return week.days.map(
    (day) => ({
      day,

      events:
        eventsByDate.get(day.date) ?? [],
    })
  );
}


// =========================================================
// OCCUPIED TIME CALCULATION
// =========================================================

export function getOccupiedCalendarMinutes(
  events: CalendarEvent[]
): number {
  const eventsByDate =
    new Map<string, CalendarEvent[]>();

  for (const event of events) {
    const existing =
      eventsByDate.get(event.date) ?? [];

    existing.push(event);

    eventsByDate.set(
      event.date,
      existing
    );
  }

  let totalMinutes = 0;

  for (
    const dayEvents
    of eventsByDate.values()
  ) {
    const sorted =
      [...dayEvents].sort(
        (a, b) =>
          a.startMinute - b.startMinute
      );

    let currentStart:
      number | null = null;

    let currentEnd:
      number | null = null;

    for (const event of sorted) {
      if (
        currentStart === null ||
        currentEnd === null
      ) {
        currentStart =
          event.startMinute;

        currentEnd =
          event.endMinute;

        continue;
      }

      if (
        event.startMinute <= currentEnd
      ) {
        currentEnd = Math.max(
          currentEnd,
          event.endMinute
        );
      } else {
        totalMinutes +=
          currentEnd - currentStart;

        currentStart =
          event.startMinute;

        currentEnd =
          event.endMinute;
      }
    }

    if (
      currentStart !== null &&
      currentEnd !== null
    ) {
      totalMinutes +=
        currentEnd - currentStart;
    }
  }

  return totalMinutes;
}


// =========================================================
// WEEKLY CALENDAR SUMMARY
// =========================================================

export function getWeeklyCalendarSummary(
  events: PositionedCalendarEvent[]
): WeeklyCalendarSummary {
  return {
    totalEvents:
      events.length,

    totalScheduledMinutes:
      events.reduce(
        (total, event) =>
          total +
          (
            event.endMinute -
            event.startMinute
          ),
        0
      ),

    totalOccupiedMinutes:
      getOccupiedCalendarMinutes(
        events
      ),

    overlappingEvents:
      events.filter(
        (event) => event.hasOverlap
      ).length,

    daysWithEvents:
      new Set(
        events.map(
          (event) => event.date
        )
      ).size,
  };
}