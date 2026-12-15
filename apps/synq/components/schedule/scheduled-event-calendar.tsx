"use client";

import {
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Layers,
  MapPin,
  Users,
  X,
} from "lucide-react";

import {
  SCHEDULED_EVENT_TYPES,
  formatScheduledEventType,
  formatScheduledEventTimeRange,
  formatScheduledEventDuration,
  getScheduledEventDuration,
  getScheduledEventColor,
  type ResolvedScheduledEvent,
  type ScheduledEventType,
} from "@repo/supabase/types/scheduled-events";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  addCalendarWeeks,
  formatCalendarDate,
  formatCalendarWeekRange,
  getCalendarTimeRange,
  getCalendarHeight,
  getCalendarHourMarkers,
  positionCalendarEvents,
  getCalendarDaySchedules,
  type CalendarWeek,
} from "../../lib/weekly-calendar";

import {
  DEFAULT_SCHEDULED_EVENT_CALENDAR_FILTERS,
  filterScheduledCalendarEvents,
  getScheduledEventCalendarEvents,
  getScheduledCalendarDaySummary,
  hasScheduledCalendarFilters,
  type ScheduledEventCalendarFilters,
} from "../../lib/scheduled-event-calendar";

import {
  CreateScheduledEventDialog,
} from "./create-scheduled-event-dialog";

import {
  EditScheduledEventDialog,
} from "./edit-scheduled-event-dialog";

import {
  DeleteScheduledEventDialog,
} from "./delete-scheduled-event-dialog";


// =========================================================
// CONSTANTS
// =========================================================

const HOUR_HEIGHT = 80;

const DAY_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];


// =========================================================
// PROPS
// =========================================================

type ScheduledEventCalendarProps = {
  teamId: string;
  teamName: string;

  events: readonly ResolvedScheduledEvent[];

  groups: readonly ResolvedPracticeGroup[];

  week: CalendarWeek;

  today: string;

  timezone: string;

  canManage: boolean;
};


// =========================================================
// SHARED STYLES
// =========================================================

const navigationButtonClassName =
  "inline-flex h-9 w-9 items-center justify-center " +
  "rounded-lg border border-border bg-surface " +
  "text-muted transition hover:border-primary/40 " +
  "hover:text-primary";

const selectClassName =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2 text-sm text-foreground " +
  "outline-none focus:border-primary";


// =========================================================
// SCHEDULE URL
// =========================================================

function getScheduleUrl(
  date: string
): string {
  return `/schedule?date=${encodeURIComponent(date)}`;
}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function ScheduledEventCalendar({
  teamId,
  teamName,
  events,
  groups,
  week,
  today,
  timezone,
  canManage,
}: ScheduledEventCalendarProps) {
  const [filters, setFilters] =
    useState<ScheduledEventCalendarFilters>(
      DEFAULT_SCHEDULED_EVENT_CALENDAR_FILTERS
    );

  const [selectedEventId, setSelectedEventId] =
    useState<string | null>(null);


  // =======================================================
  // PRACTICE GROUP OPTIONS
  // =======================================================

  const availableGroups = useMemo(
    () =>
      [...groups].sort(
        (a, b) =>
          Number(b.isActive) -
            Number(a.isActive) ||
          a.sortOrder - b.sortOrder ||
          a.name.localeCompare(b.name)
      ),
    [groups]
  );

  const hasActiveGroups = groups.some(
    (group) => group.isActive
  );


  // =======================================================
  // FILTERED EVENTS
  // =======================================================

  const filteredEvents = useMemo(
    () =>
      filterScheduledCalendarEvents(
        events,
        filters
      ),
    [events, filters]
  );

  const hasFilters =
    hasScheduledCalendarFilters(filters);

  const eventsById = useMemo(
    () =>
      new Map(
        filteredEvents.map(
          (event) => [event.id, event]
        )
      ),
    [filteredEvents]
  );

  const selectedEvent =
    selectedEventId
      ? eventsById.get(selectedEventId) ??
        null
      : null;


  // =======================================================
  // CALENDAR POSITIONING
  // =======================================================

  const calendarEvents = useMemo(
    () =>
      getScheduledEventCalendarEvents(
        filteredEvents,
        week
      ),
    [filteredEvents, week]
  );

  const timeRange = useMemo(
    () =>
      getCalendarTimeRange(
        calendarEvents
      ),
    [calendarEvents]
  );

  const calendarHeight =
    getCalendarHeight(
      timeRange,
      HOUR_HEIGHT
    );

  const hourMarkers = useMemo(
    () =>
      getCalendarHourMarkers(
        timeRange
      ),
    [timeRange]
  );

  const positionedEvents = useMemo(
    () =>
      positionCalendarEvents(
        calendarEvents,
        timeRange
      ),
    [calendarEvents, timeRange]
  );

  const daySchedules = useMemo(
    () =>
      getCalendarDaySchedules(
        week,
        positionedEvents
      ),
    [week, positionedEvents]
  );

  const daySummaries = useMemo(
    () =>
      new Map(
        week.days.map((day) => [
          day.date,

          getScheduledCalendarDaySummary(
            filteredEvents,
            day.date
          ),
        ])
      ),
    [filteredEvents, week]
  );


  // =======================================================
  // WEEK NAVIGATION
  // =======================================================

  const previousWeek =
    addCalendarWeeks(
      week.startDate,
      -1
    );

  const nextWeek =
    addCalendarWeeks(
      week.startDate,
      1
    );

  const isCurrentWeek =
    today >= week.startDate &&
    today <= week.endDate;

  const defaultEventDate =
    isCurrentWeek
      ? today
      : week.startDate;


  // =======================================================
  // FILTER HANDLERS
  // =======================================================

  function updateFilters(
    updates:
      Partial<ScheduledEventCalendarFilters>
  ) {
    setFilters((previous) => ({
      ...previous,
      ...updates,
    }));

    setSelectedEventId(null);
  }

  function resetFilters() {
    setFilters(
      DEFAULT_SCHEDULED_EVENT_CALENDAR_FILTERS
    );

    setSelectedEventId(null);
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

      {/* ===============================================
          CALENDAR HEADER
      =============================================== */}

      <div className="space-y-5 border-b border-border p-5">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CalendarDays
                className="h-5 w-5"
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Weekly schedule
              </h2>

              <p className="mt-0.5 text-sm text-muted">
                {teamName}
              </p>
            </div>
          </div>

          {canManage && (
            <CreateScheduledEventDialog
              teamId={teamId}
              teamName={teamName}
              groups={groups}
              defaultDate={defaultEventDate}
              disabled={!hasActiveGroups}
              defaultPracticeGroupIds={
                filters.practiceGroupId === "all"
                  ? []
                  : [filters.practiceGroupId]
              }
            />
          )}
        </div>


        {/* =============================================
            WEEK NAVIGATION
        ============================================= */}

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">

            <Link
              href={getScheduleUrl(previousWeek)}
              aria-label="Previous week"
              title="Previous week"
              scroll={false}
              className={navigationButtonClassName}
            >
              <ChevronLeft
                className="h-5 w-5"
              />
            </Link>

            <Link
              href={getScheduleUrl(nextWeek)}
              aria-label="Next week"
              title="Next week"
              scroll={false}
              className={navigationButtonClassName}
            >
              <ChevronRight
                className="h-5 w-5"
              />
            </Link>

            <Link
              href={getScheduleUrl(today)}
              scroll={false}
              className={[
                "inline-flex h-9 items-center",
                "rounded-lg border px-3",
                "text-sm font-medium transition",
                isCurrentWeek
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-surface text-foreground hover:border-primary/40",
              ].join(" ")}
            >
              Today
            </Link>

          </div>

          <div className="text-sm font-semibold text-foreground sm:text-base">
            {formatCalendarWeekRange(
              week.startDate,
              week.endDate
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Clock className="h-3.5 w-3.5" />

            {timezone}
          </div>

        </div>


        {/* =============================================
            FILTERS
        ============================================= */}

        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-background p-3">

          <div className="flex h-9 items-center gap-2 px-1 text-sm font-medium text-muted">
            <Filter className="h-4 w-4" />

            Filters
          </div>

          <div className="min-w-40 flex-1">
            <label
              htmlFor="schedule-group-filter"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Practice group
            </label>

            <select
              id="schedule-group-filter"
              value={filters.practiceGroupId}
              onChange={(event) =>
                updateFilters({
                  practiceGroupId:
                    event.target.value,
                })
              }
              className={selectClassName}
            >
              <option value="all">
                All practice groups
              </option>

              {availableGroups.map(
                (group) => (
                  <option
                    key={group.id}
                    value={group.id}
                  >
                    {group.name}

                    {!group.isActive
                      ? " (Inactive)"
                      : ""}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="min-w-40 flex-1">
            <label
              htmlFor="schedule-type-filter"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Event type
            </label>

            <select
              id="schedule-type-filter"
              value={filters.eventType}
              onChange={(event) =>
                updateFilters({
                  eventType:
                    event.target.value as
                      ScheduledEventType | "all",
                })
              }
              className={selectClassName}
            >
              <option value="all">
                All event types
              </option>

              {SCHEDULED_EVENT_TYPES.map(
                (eventType) => (
                  <option
                    key={eventType.value}
                    value={eventType.value}
                  >
                    {eventType.label}
                  </option>
                )
              )}
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-muted transition hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />

              Reset
            </button>
          )}

        </div>


        {/* =============================================
            EVENT TYPE LEGEND
        ============================================= */}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">

          {SCHEDULED_EVENT_TYPES.map(
            (eventType) => (
              <button
                key={eventType.value}
                type="button"
                aria-pressed={
                  filters.eventType ===
                  eventType.value
                }
                onClick={() =>
                  updateFilters({
                    eventType:
                      filters.eventType ===
                      eventType.value
                        ? "all"
                        : eventType.value,
                  })
                }
                className={[
                  "flex items-center gap-1.5",
                  "rounded-md px-1 py-1",
                  "text-xs transition",
                  filters.eventType !== "all" &&
                  filters.eventType !== eventType.value
                    ? "opacity-40"
                    : "opacity-100",
                ].join(" ")}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      getScheduledEventColor(
                        eventType.value
                      ),
                  }}
                />

                <span className="text-muted">
                  {eventType.label}
                </span>
              </button>
            )
          )}

        </div>

      </div>


      {/* ===============================================
          EMPTY STATE NOTICE
      =============================================== */}

      {filteredEvents.length === 0 && (
        <div className="border-b border-border bg-background px-5 py-3">

          <p className="text-sm text-muted">
            {hasFilters
              ? "No events match the selected filters."
              : "No events have been scheduled for this week."}
          </p>

          {!hasActiveGroups && canManage && (
            <Link
              href="/practice-groups"
              className="mt-1 inline-block text-sm font-medium text-primary hover:underline"
            >
              Create a practice group
            </Link>
          )}

        </div>
      )}


      {/* ===============================================
          WEEKLY CALENDAR
      =============================================== */}

      <div className="overflow-x-auto">

        <div className="min-w-[1100px]">

          {/* DAY HEADERS */}

          <div
            className="grid border-b border-border"
            style={{
              gridTemplateColumns:
                "72px repeat(7, minmax(0, 1fr))",
            }}
          >

            <div className="flex items-center justify-center border-r border-border bg-background p-2">
              <span className="text-xs font-medium text-muted">
                Time
              </span>
            </div>

            {week.days.map(
              (day, index) => {
                const summary =
                  daySummaries.get(day.date);

                return (
                  <div
                    key={day.date}
                    className={[
                      "min-w-0 border-r border-border",
                      "px-2 py-3 text-center",
                      "last:border-r-0",
                      day.isToday
                        ? "bg-primary/5"
                        : "bg-surface",
                    ].join(" ")}
                  >

                    <p className="text-xs font-medium text-muted">
                      {DAY_LABELS[index]}
                    </p>

                    <p
                      className={[
                        "mt-1 text-sm font-semibold",
                        day.isToday
                          ? "text-primary"
                          : "text-foreground",
                      ].join(" ")}
                    >
                      {formatCalendarDate(
                        day.date
                      )}
                    </p>

                    <p className="mt-1 text-[11px] text-muted">
                      {summary?.totalEvents ?? 0}{" "}
                      {summary?.totalEvents === 1
                        ? "event"
                        : "events"}
                    </p>

                    {canManage && hasActiveGroups && (
                      <div className="mt-2 flex justify-center">
                        <CreateScheduledEventDialog
                          teamId={teamId}
                          teamName={teamName}
                          groups={groups}
                          defaultDate={day.date}
                          defaultPracticeGroupIds={
                            filters.practiceGroupId === "all"
                              ? []
                              : [filters.practiceGroupId]
                          }
                          buttonLabel="Add"
                          buttonClassName="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-primary transition hover:border-primary/40"
                        />
                      </div>
                    )}

                  </div>
                );
              }
            )}

          </div>


          {/* CALENDAR BODY */}

          <div
            className="grid"
            style={{
              gridTemplateColumns:
                "72px repeat(7, minmax(0, 1fr))",
            }}
          >

            {/* TIME AXIS */}

            <div
              className="relative border-r border-border bg-background"
              style={{
                height: calendarHeight,
              }}
            >
              {hourMarkers
                .filter(
                  (marker) =>
                    marker.minute <
                    timeRange.endMinute
                )
                .map((marker) => (
                  <div
                    key={marker.minute}
                    className="absolute inset-x-0 border-t border-border px-2 pt-1"
                    style={{
                      top:
                        `${marker.topPercent}%`,
                    }}
                  >
                    <span className="text-[11px] font-medium text-muted">
                      {marker.label}
                    </span>
                  </div>
                ))}
            </div>


            {/* DAY COLUMNS */}

            {daySchedules.map(
              ({ day, events: dayEvents }) => (
                <div
                  key={day.date}
                  className={[
                    "relative min-w-0",
                    "border-r border-border",
                    "last:border-r-0",
                    day.isToday
                      ? "bg-primary/[0.025]"
                      : "bg-surface",
                  ].join(" ")}
                  style={{
                    height: calendarHeight,
                  }}
                >

                  {/* HORIZONTAL GRID LINES */}

                  {hourMarkers
                    .filter(
                      (marker) =>
                        marker.minute <
                        timeRange.endMinute
                    )
                    .map((marker) => (
                      <div
                        key={marker.minute}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 border-t border-border"
                        style={{
                          top:
                            `${marker.topPercent}%`,
                        }}
                      />
                    ))}


                  {/* SCHEDULED EVENT CARDS */}

                  {dayEvents.map(
                    (positionedEvent) => {
                      const event =
                        eventsById.get(
                          positionedEvent.sourceId
                        );

                      if (!event) {
                        return null;
                      }

                      const color =
                        getScheduledEventColor(
                          event.eventType
                        );

                      const duration =
                        positionedEvent.endMinute -
                        positionedEvent.startMinute;

                      const isSelected =
                        selectedEventId === event.id;

                      return (
                        <button
                          key={event.id}
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={
                            `${event.title}, ` +
                            formatScheduledEventTimeRange(
                              event.startTime,
                              event.endTime
                            )
                          }
                          title={
                            `${event.title}\n` +
                            formatScheduledEventTimeRange(
                              event.startTime,
                              event.endTime
                            ) +
                            `\n${event.athleteCount} athletes`
                          }
                          onClick={() =>
                            setSelectedEventId(
                              isSelected
                                ? null
                                : event.id
                            )
                          }
                          className={[
                            "absolute z-10",
                            "overflow-hidden rounded-md",
                            "border border-l-[3px]",
                            "px-1.5 py-1 text-left",
                            "transition hover:brightness-95",
                            "focus-visible:outline-2",
                            "focus-visible:outline-primary",
                            isSelected
                              ? "ring-2 ring-primary ring-offset-1"
                              : "",
                          ].join(" ")}
                          style={{
                            top:
                              `${positionedEvent.topPercent}%`,

                            height:
                              `${positionedEvent.heightPercent}%`,

                            left:
                              `calc(${positionedEvent.leftPercent}% + 2px)`,

                            width:
                              `calc(${positionedEvent.widthPercent}% - 4px)`,

                            borderColor:
                              `${color}45`,

                            borderLeftColor:
                              color,

                            backgroundColor:
                              `${color}18`,
                          }}
                        >

                          <p className="truncate text-[11px] font-semibold leading-tight text-foreground">
                            {event.title}
                          </p>

                          {duration >= 30 && (
                            <p className="mt-0.5 truncate text-[10px] leading-tight text-muted">
                              {formatScheduledEventTimeRange(
                                event.startTime,
                                event.endTime
                              )}
                            </p>
                          )}

                          {duration >= 45 && (
                            <div className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                              <Users
                                className="h-3 w-3 shrink-0"
                              />

                              <span className="truncate">
                                {event.athleteCount}{" "}
                                athletes
                              </span>
                            </div>
                          )}

                          {duration >= 60 &&
                            event.location && (
                              <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted">
                                <MapPin
                                  className="h-3 w-3 shrink-0"
                                />

                                <span className="truncate">
                                  {event.location}
                                </span>
                              </div>
                            )}

                        </button>
                      );
                    }
                  )}

                </div>
              )
            )}

          </div>

        </div>

      </div>


      {/* ===============================================
          SELECTED EVENT DETAILS
      =============================================== */}

      {selectedEvent && (
        <div className="border-t border-border bg-background p-5">

          <div className="rounded-xl border border-border bg-surface p-5">

            {/* EVENT HEADER */}

            <div className="flex items-start justify-between gap-4">

              <div className="flex min-w-0 items-start gap-3">

                <div
                  className="mt-1 h-10 w-1 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      getScheduledEventColor(
                        selectedEvent.eventType
                      ),
                  }}
                />

                <div className="min-w-0">
                  <h3 className="break-words text-lg font-semibold text-foreground">
                    {selectedEvent.title}
                  </h3>

                  <p className="mt-1 text-sm text-muted">
                    {formatScheduledEventType(
                      selectedEvent.eventType
                    )}
                  </p>
                </div>

              </div>

              <button
                type="button"
                aria-label="Close event details"
                onClick={() =>
                  setSelectedEventId(null)
                }
                className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>

            </div>


            {/* EVENT INFORMATION */}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              <div className="flex items-start gap-2">
                <CalendarDays
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                />

                <div>
                  <p className="text-xs text-muted">
                    Date
                  </p>

                  <p className="mt-1 text-sm font-medium text-foreground">
                    {formatCalendarDate(
                      selectedEvent.eventDate
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                />

                <div>
                  <p className="text-xs text-muted">
                    Time
                  </p>

                  <p className="mt-1 text-sm font-medium text-foreground">
                    {formatScheduledEventTimeRange(
                      selectedEvent.startTime,
                      selectedEvent.endTime
                    )}
                  </p>

                  <p className="mt-0.5 text-xs text-muted">
                    {formatScheduledEventDuration(
                      getScheduledEventDuration(
                        selectedEvent
                      )
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Users
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                />

                <div>
                  <p className="text-xs text-muted">
                    Participants
                  </p>

                  <p className="mt-1 text-sm font-medium text-foreground">
                    {selectedEvent.athleteCount}{" "}
                    athletes
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                />

                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    Location
                  </p>

                  <p className="mt-1 break-words text-sm font-medium text-foreground">
                    {selectedEvent.location ??
                      "Not specified"}
                  </p>
                </div>
              </div>

            </div>


            {/* PRACTICE GROUPS */}

            <div className="mt-5 border-t border-border pt-4">

              <div className="flex items-center gap-2">
                <Layers
                  className="h-4 w-4 text-muted"
                />

                <h4 className="text-sm font-medium text-foreground">
                  Practice groups
                </h4>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">

                {selectedEvent.practiceGroups.map(
                  (group) => (
                    <Link
                      key={group.id}
                      href={`/practice-groups/${group.id}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:border-primary/40"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            group.color,
                        }}
                      />

                      {group.name}

                      {!group.isActive && (
                        <span className="text-warning">
                          Inactive
                        </span>
                      )}
                    </Link>
                  )
                )}

              </div>

              {selectedEvent.hasUnresolvedPracticeGroups && (
                <p className="mt-2 text-xs text-warning">
                  One or more assigned practice
                  groups are unavailable.
                </p>
              )}

              {!selectedEvent.hasParticipants && (
                <p className="mt-2 text-xs text-warning">
                  This event currently has no
                  participating athletes.
                </p>
              )}

            </div>


            {/* PARTICIPATING ATHLETES */}

            {selectedEvent.athletes.length > 0 && (
              <details className="mt-4 rounded-lg border border-border">

                <summary className="cursor-pointer px-3 py-3 text-sm font-medium text-foreground">
                  View participating athletes
                  ({selectedEvent.athleteCount})
                </summary>

                <div className="grid max-h-48 gap-2 overflow-y-auto border-t border-border p-3 sm:grid-cols-2 lg:grid-cols-3">

                  {selectedEvent.athletes.map(
                    (athlete) => (
                      <Link
                        key={athlete.id}
                        href={`/roster/${athlete.id}`}
                        className="flex items-center justify-between gap-2 rounded-md bg-background px-3 py-2 text-xs transition hover:text-primary"
                      >
                        <span className="truncate font-medium">
                          {athlete.displayName}
                        </span>

                        {athlete.jerseyNumber !== null && (
                          <span className="shrink-0 text-muted">
                            #{athlete.jerseyNumber}
                          </span>
                        )}
                      </Link>
                    )
                  )}

                </div>

              </details>
            )}


            {/* NOTES */}

            {selectedEvent.notes && (
              <div className="mt-4 border-t border-border pt-4">

                <h4 className="text-sm font-medium text-foreground">
                  Notes
                </h4>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                  {selectedEvent.notes}
                </p>

              </div>
            )}


            {/* MANAGEMENT ACTIONS */}

            {canManage && (
              <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">

                <EditScheduledEventDialog
                  key={`edit-${selectedEvent.id}`}
                  teamId={teamId}
                  teamName={teamName}
                  event={selectedEvent}
                  groups={groups}
                />

                <DeleteScheduledEventDialog
                  key={`delete-${selectedEvent.id}`}
                  teamId={teamId}
                  event={selectedEvent}
                />

              </div>
            )}

          </div>

        </div>
      )}


      {/* ===============================================
          CALENDAR FOOTER
      =============================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-5 py-3">

        <p className="text-xs text-muted">
          Showing {filteredEvents.length} of{" "}
          {events.length} scheduled events
        </p>

        <p className="text-xs text-muted">
          Select an event to view its details.
        </p>

      </div>

    </section>
  );
}