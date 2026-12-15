import {
  CalendarDays,
} from "lucide-react";

import {
  formatClassWeekday,
} from "@repo/supabase/types/class-schedules";

import {
  DEFAULT_CALENDAR_HOUR_HEIGHT,

  formatCalendarDate,

  getCalendarTimeRange,

  getCalendarHeight,

  getCalendarHourMarkers,

  positionCalendarEvents,

  getCalendarDaySchedules,
} from "../../lib/weekly-calendar";

import type {
  CalendarWeek,
  CalendarEvent,
} from "../../lib/weekly-calendar";

import {
  CalendarEventCard,
} from "./calendar-event-card";

import type {
  CalendarEventColor,
} from "./calendar-event-card";


// =========================================================
// CONSTANTS
// =========================================================

const CALENDAR_COLORS: readonly CalendarEventColor[] = [
  "primary",
  "secondary",
  "blue",
  "purple",
  "teal",
  "orange",
  "rose",
];

const TIME_COLUMN_WIDTH = 76;

const DEFAULT_DAY_COLUMN_WIDTH = 140;

const MINIMUM_EVENT_LANE_WIDTH = 85;


// =========================================================
// TYPES
// =========================================================

type WeeklyCalendarProps = {
  week: CalendarWeek;

  events: CalendarEvent[];

  hourHeight?: number;

  dayColumnWidth?: number;

  defaultStartMinute?: number;

  defaultEndMinute?: number;

  eventColors?: Record<
    string,
    CalendarEventColor
  >;

  emptyMessage?: string;
};


// =========================================================
// EVENT COLOR
// =========================================================

function getCalendarEventColor(
  groupId: string
): CalendarEventColor {
  let hash = 0;

  for (
    let index = 0;
    index < groupId.length;
    index++
  ) {
    hash =
      (
        (hash << 5) -
        hash +
        groupId.charCodeAt(index)
      ) | 0;
  }

  const colorIndex =
    Math.abs(hash) %
    CALENDAR_COLORS.length;

  return (
    CALENDAR_COLORS[colorIndex] ??
    "primary"
  );
}


// =========================================================
// COMPONENT
// =========================================================

export function WeeklyCalendar({
  week,

  events,

  hourHeight =
    DEFAULT_CALENDAR_HOUR_HEIGHT,

  dayColumnWidth =
    DEFAULT_DAY_COLUMN_WIDTH,

  defaultStartMinute,

  defaultEndMinute,

  eventColors,

  emptyMessage =
    "No scheduled events for this week.",
}: WeeklyCalendarProps) {


  // =======================================================
  // FILTER EVENTS TO THE DISPLAYED WEEK
  // =======================================================

  const visibleDates =
    new Set(
      week.days
        .filter(
          (day) => day.isWithinTerm
        )
        .map(
          (day) => day.date
        )
    );

  const visibleEvents =
    events.filter(
      (event) =>
        visibleDates.has(event.date)
    );


  // =======================================================
  // CALENDAR CALCULATIONS
  // =======================================================

  const timeRange =
    getCalendarTimeRange(
      visibleEvents,
      defaultStartMinute,
      defaultEndMinute
    );

  const resolvedHourHeight =
    Number.isFinite(hourHeight) &&
    hourHeight > 0
      ? hourHeight
      : DEFAULT_CALENDAR_HOUR_HEIGHT;

  const calendarHeight =
    getCalendarHeight(
      timeRange,
      resolvedHourHeight
    );

  const hourMarkers =
    getCalendarHourMarkers(
      timeRange
    );

  const positionedEvents =
    positionCalendarEvents(
      visibleEvents,
      timeRange
    );

  const daySchedules =
    getCalendarDaySchedules(
      week,
      positionedEvents
    );


  // =======================================================
  // RESPONSIVE COLUMN WIDTHS
  // =======================================================

  const resolvedDayColumnWidth =
    Number.isFinite(dayColumnWidth) &&
    dayColumnWidth > 0
      ? dayColumnWidth
      : DEFAULT_DAY_COLUMN_WIDTH;

  const dayColumnWidths =
    daySchedules.map(
      ({ events: dayEvents }) => {
        const maximumLanes =
          dayEvents.reduce(
            (maximum, event) =>
              Math.max(
                maximum,
                event.laneCount
              ),
            1
          );

        return Math.max(
          resolvedDayColumnWidth,

          maximumLanes *
            MINIMUM_EVENT_LANE_WIDTH
        );
      }
    );

  const minimumCalendarWidth =
    TIME_COLUMN_WIDTH +

    dayColumnWidths.reduce(
      (total, width) =>
        total + width,
      0
    );

  const gridTemplateColumns = [
    `${TIME_COLUMN_WIDTH}px`,

    ...dayColumnWidths.map(
      (width) =>
        `minmax(${width}px, 1fr)`
    ),
  ].join(" ");


  // =======================================================
  // EVENT COLOR RESOLUTION
  // =======================================================

  function resolveEventColor(
    groupId: string
  ): CalendarEventColor {
    return (
      eventColors?.[groupId] ??
      getCalendarEventColor(groupId)
    );
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section
      aria-label="Weekly calendar"
      className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface"
    >

      {/* EMPTY WEEK NOTICE */}

      {visibleEvents.length === 0 && (
        <div className="flex items-center gap-3 border-b border-border bg-background px-4 py-3">
          <CalendarDays className="size-4 shrink-0 text-muted" />

          <p className="text-sm text-muted">
            {emptyMessage}
          </p>
        </div>
      )}


      {/* SCROLLABLE CALENDAR */}

      <div
        role="region"
        aria-label="Scrollable weekly calendar"
        tabIndex={0}
        className="max-h-[75dvh] overflow-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-primary"
      >
        <div
          style={{
            minWidth:
              minimumCalendarWidth,
          }}
          className="w-full"
        >

          {/* WEEKDAY HEADER */}

          <div
            style={{
              gridTemplateColumns,
            }}
            className="sticky top-0 z-30 grid border-b border-border bg-surface shadow-sm"
          >

            {/* TIME HEADER */}

            <div className="sticky left-0 z-40 flex items-center justify-center border-r border-border bg-surface px-2 py-3">
              <span className="text-xs font-medium text-muted">
                Time
              </span>
            </div>


            {/* DAY HEADERS */}

            {week.days.map(
              (day) => (
                <div
                  key={day.date}
                  aria-current={
                    day.isToday
                      ? "date"
                      : undefined
                  }
                  className={[
                    "min-w-0 border-r border-border",
                    "px-2 py-3 text-center",
                    "last:border-r-0",

                    !day.isWithinTerm
                      ? "bg-background text-muted"
                      : "bg-surface",

                    day.isToday &&
                    day.isWithinTerm
                      ? "bg-primary-soft"
                      : "",
                  ].join(" ")}
                >
                  <p
                    className={[
                      "text-xs font-medium",

                      day.isToday
                        ? "text-primary"
                        : "text-muted",
                    ].join(" ")}
                  >
                    {formatClassWeekday(
                      day.dayOfWeek,
                      true
                    )}
                  </p>

                  <div className="mt-1 flex items-center justify-center gap-1.5">
                    <span
                      className={[
                        "text-sm font-semibold",

                        day.isToday
                          ? "text-primary"
                          : "",
                      ].join(" ")}
                    >
                      {formatCalendarDate(
                        day.date
                      )}
                    </span>

                    {day.isToday && (
                      <span
                        aria-label="Today"
                        className="size-2 rounded-full bg-primary"
                      />
                    )}
                  </div>

                  {!day.isWithinTerm && (
                    <p className="mt-1 text-[10px] text-muted">
                      Outside term
                    </p>
                  )}
                </div>
              )
            )}

          </div>


          {/* CALENDAR BODY */}

          <div
            style={{
              gridTemplateColumns,

              height: calendarHeight,
            }}
            className="relative grid"
          >

            {/* TIME COLUMN */}

            <div className="sticky left-0 z-20 border-r border-border bg-surface">
              {hourMarkers.map(
                (marker) => (
                  <div
                    key={marker.minute}
                    style={{
                      top:
                        `${marker.topPercent}%`,
                    }}
                    className={[
                      "absolute inset-x-0",
                      "px-2 text-right",
                      "text-[10px] font-medium",
                      "tabular-nums text-muted",

                      marker.topPercent === 0
                        ? "translate-y-1"

                        : marker.topPercent === 100
                          ? "-translate-y-full"

                          : "-translate-y-1/2",
                    ].join(" ")}
                  >
                    {marker.label}
                  </div>
                )
              )}
            </div>


            {/* DAY COLUMNS */}

            {daySchedules.map(
              ({
                day,
                events: dayEvents,
              }) => (
                <div
                  key={day.date}
                  className={[
                    "relative min-w-0",
                    "border-r border-border",
                    "last:border-r-0",

                    !day.isWithinTerm
                      ? "bg-background"
                      : "bg-surface",

                    day.isToday &&
                    day.isWithinTerm
                      ? "bg-primary-soft/30"
                      : "",
                  ].join(" ")}
                >

                  {/* HOURLY GRID LINES */}

                  {hourMarkers.map(
                    (marker) => (
                      <div
                        key={marker.minute}
                        aria-hidden="true"
                        style={{
                          top:
                            `${marker.topPercent}%`,
                        }}
                        className="pointer-events-none absolute inset-x-0 border-t border-border"
                      />
                    )
                  )}


                  {/* HALF-HOUR GRID LINES */}

                  {hourMarkers
                    .filter(
                      (marker) =>
                        marker.minute + 30 <
                        timeRange.endMinute
                    )
                    .map(
                      (marker) => {
                        const topPercent =
                          (
                            (
                              marker.minute +
                              30 -
                              timeRange.startMinute
                            ) /
                            timeRange.totalMinutes
                          ) * 100;

                        return (
                          <div
                            key={`half-${marker.minute}`}
                            aria-hidden="true"
                            style={{
                              top:
                                `${topPercent}%`,
                            }}
                            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border/60"
                          />
                        );
                      }
                    )}


                  {/* CALENDAR EVENTS */}

                  {dayEvents.map(
                    (event) => (
                      <CalendarEventCard
                        key={event.id}
                        event={event}
                        color={
                          resolveEventColor(
                            event.groupId
                          )
                        }
                      />
                    )
                  )}

                </div>
              )
            )}

          </div>

        </div>
      </div>


      {/* CALENDAR FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background px-4 py-3">
        <p className="text-xs text-muted">
          {visibleEvents.length}
          {" "}
          {visibleEvents.length === 1
            ? "scheduled event"
            : "scheduled events"}
        </p>

        <p className="text-xs text-muted">
          Scroll to view additional days and times.
        </p>
      </div>

    </section>
  );
}