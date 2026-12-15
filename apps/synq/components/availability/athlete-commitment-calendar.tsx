"use client";

import { useMemo, useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Info,
} from "lucide-react";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import {
  addCalendarWeeks,
  formatCalendarWeekRange,
  getCalendarWeek,
  getCalendarWeekStart,
} from "../../lib/weekly-calendar";

import type {
  CalendarWeek,
} from "../../lib/weekly-calendar";

import {
  DEFAULT_COMMITMENT_FILTERS,
  filterCommitmentEvents,
  getAthleteCommitmentEvents,
  getAthleteCommitmentSummary,
  getTimedCommitmentEvents,
} from "../../lib/athlete-commitment-calendar";

import type {
  AthleteCommitmentEvent,
  CommitmentCategory,
  CommitmentCalendarFilters as CalendarFilters,
} from "../../lib/athlete-commitment-calendar";

import {
  AllDayCommitments,
} from "../calendar/all-day-commitments";

import {
  WeeklyCalendar,
} from "../calendar/weekly-calendar";

import type {
  CalendarEventColor,
} from "../calendar/calendar-event-card";

import {
  CommitmentCalendarFilters,
} from "./commitment-calendar-filters";

import {
  CommitmentCalendarSummary,
} from "./commitment-calendar-summary";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AthleteCommitmentCalendarProps = {
  meetings: ClassCalendarMeeting[];

  availability: AthleteAvailability[];

  academicTerm?: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;

  today: string;

  timezone: string;
};


// =========================================================
// CALENDAR CONFIGURATION
// =========================================================

const MINIMUM_DAY_COLUMN_WIDTH = 140;
const MINIMUM_EVENT_LANE_WIDTH = 85;
const TIME_COLUMN_WIDTH = 76;

const DEFAULT_START_MINUTE = 7 * 60;
const DEFAULT_END_MINUTE = 19 * 60;
const HOUR_HEIGHT = 64;

const COMMITMENT_COLORS: Record<
  CommitmentCategory,
  CalendarEventColor
> = {
  academic: "blue",
  unavailable: "rose",
  preferred: "teal",
  avoid: "orange",
};


// =========================================================
// EVENT COLORS
// =========================================================

function getCommitmentEventColors(
  events: AthleteCommitmentEvent[]
): Record<string, CalendarEventColor> {
  const colors: Record<
    string,
    CalendarEventColor
  > = {};

  for (const event of events) {
    const color =
      COMMITMENT_COLORS[event.category];

    colors[event.id] = color;
    colors[event.groupId] = color;
  }

  return colors;
}


// =========================================================
// DISPLAY WEEK
// =========================================================

function getCommitmentDisplayWeek(
  week: CalendarWeek
): CalendarWeek {
  return {
    ...week,

    days: week.days.map((day) => ({
      ...day,
      isWithinTerm: true,
    })),
  };
}


// =========================================================
// MAXIMUM SIMULTANEOUS EVENTS
// =========================================================

function getMaximumConcurrentEvents(
  events: AthleteCommitmentEvent[]
): number {
  const eventsByDate = new Map<
    string,
    AthleteCommitmentEvent[]
  >();

  for (const event of events) {
    if (
      event.isAllDay ||
      event.endMinute <= event.startMinute
    ) {
      continue;
    }

    const dayEvents =
      eventsByDate.get(event.date) ?? [];

    dayEvents.push(event);

    eventsByDate.set(
      event.date,
      dayEvents
    );
  }

  let maximum = 0;

  for (const dayEvents of eventsByDate.values()) {
    const boundaries = dayEvents.flatMap(
      (event) => [
        {
          minute: event.startMinute,
          change: 1,
        },
        {
          minute: event.endMinute,
          change: -1,
        },
      ]
    );

    boundaries.sort(
      (first, second) =>
        first.minute - second.minute ||
        first.change - second.change
    );

    let concurrent = 0;

    for (const boundary of boundaries) {
      concurrent += boundary.change;

      maximum = Math.max(
        maximum,
        concurrent
      );
    }
  }

  return maximum;
}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function AthleteCommitmentCalendar({
  meetings,
  availability,
  academicTerm = null,
  today,
  timezone,
}: AthleteCommitmentCalendarProps) {
  const [
    selectedWeekStart,
    setSelectedWeekStart,
  ] = useState<string>(
    () => getCalendarWeekStart(today)
  );

  const [filters, setFilters] =
    useState<CalendarFilters>(
      () => ({
        ...DEFAULT_COMMITMENT_FILTERS,
      })
    );

  const currentWeekStart =
    getCalendarWeekStart(today);

  const isCurrentWeek =
    selectedWeekStart === currentWeekStart;


// =========================================================
// ACADEMIC WEEK
// =========================================================

  const academicWeek = useMemo(
    () =>
      getCalendarWeek(
        selectedWeekStart,
        today,
        academicTerm?.startDate ??
          selectedWeekStart,
        academicTerm?.endDate ??
          selectedWeekStart
      ),
    [
      selectedWeekStart,
      today,
      academicTerm?.startDate,
      academicTerm?.endDate,
    ]
  );


// =========================================================
// DISPLAY WEEK
// =========================================================

  const displayWeek = useMemo(
    () =>
      getCommitmentDisplayWeek(
        academicWeek
      ),
    [academicWeek]
  );


// =========================================================
// COMPLETE COMMITMENT COLLECTION
// =========================================================

  const commitmentEvents = useMemo(
    () =>
      getAthleteCommitmentEvents(
        academicTerm ? meetings : [],
        availability,
        academicWeek
      ),
    [
      meetings,
      availability,
      academicWeek,
      academicTerm,
    ]
  );


// =========================================================
// UNFILTERED STATISTICS
// =========================================================

  const summary = useMemo(
    () =>
      getAthleteCommitmentSummary(
        commitmentEvents
      ),
    [commitmentEvents]
  );


// =========================================================
// FILTERED DISPLAY EVENTS
// =========================================================

  const visibleEvents = useMemo(
    () =>
      filterCommitmentEvents(
        commitmentEvents,
        filters
      ),
    [commitmentEvents, filters]
  );

  const timedEvents = useMemo(
    () =>
      getTimedCommitmentEvents(
        visibleEvents
      ),
    [visibleEvents]
  );


// =========================================================
// EVENT COLORS
// =========================================================

  const eventColors = useMemo(
    () =>
      getCommitmentEventColors(
        visibleEvents
      ),
    [visibleEvents]
  );


// =========================================================
// SHARED CALENDAR COLUMN WIDTH
// =========================================================

  const dayColumnWidth = useMemo(
    () => {
      const allTimedEvents =
        getTimedCommitmentEvents(
          commitmentEvents
        );

      const maximumConcurrent =
        getMaximumConcurrentEvents(
          allTimedEvents
        );

      return Math.max(
        MINIMUM_DAY_COLUMN_WIDTH,
        maximumConcurrent *
          MINIMUM_EVENT_LANE_WIDTH
      );
    },
    [commitmentEvents]
  );

  const calendarMinimumWidth =
    TIME_COLUMN_WIDTH +
    displayWeek.days.length *
      dayColumnWidth;


// =========================================================
// ACADEMIC TERM STATUS
// =========================================================

  const hasAcademicTermDatesInWeek =
    academicTerm !== null &&
    academicWeek.days.some(
      (day) => day.isWithinTerm
    );

  const isPartialAcademicWeek =
    academicTerm !== null &&
    hasAcademicTermDatesInWeek &&
    academicWeek.days.some(
      (day) => !day.isWithinTerm
    );

  const allEventsHidden =
    commitmentEvents.length > 0 &&
    visibleEvents.length === 0;

  const hasHiddenHardConstraints =
    commitmentEvents.some(
      (event) =>
        event.isHardConstraint &&
        !filters[event.category]
    );


// =========================================================
// WEEK NAVIGATION
// =========================================================

  function handlePreviousWeek(): void {
    setSelectedWeekStart(
      (previous) =>
        addCalendarWeeks(previous, -1)
    );
  }

  function handleNextWeek(): void {
    setSelectedWeekStart(
      (previous) =>
        addCalendarWeeks(previous, 1)
    );
  }

  function handleCurrentWeek(): void {
    setSelectedWeekStart(
      currentWeekStart
    );
  }

  function handleAcademicTermStart(): void {
    if (!academicTerm) {
      return;
    }

    setSelectedWeekStart(
      getCalendarWeekStart(
        academicTerm.startDate
      )
    );
  }


// =========================================================
// COMPONENT RENDER
// =========================================================

  return (
    <section className="min-w-0 space-y-5">

      {/* CALENDAR HEADER */}

      <header className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">
                Weekly commitments
              </h2>

              <p className="mt-1 text-sm text-muted">
                Academic classes, unavailable periods,
                and scheduling preferences.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isCurrentWeek}
            onClick={handleCurrentWeek}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-background disabled:opacity-50"
          >
            Today
          </button>
        </div>

        {/* WEEK NAVIGATION */}

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-2">
          <button
            type="button"
            onClick={handlePreviousWeek}
            aria-label="Previous week"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:border-primary hover:text-primary"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            aria-live="polite"
            className="min-w-0 text-center"
          >
            <p className="text-sm font-semibold text-foreground sm:text-base">
              {formatCalendarWeekRange(
                displayWeek.startDate,
                displayWeek.endDate
              )}
            </p>

            {isCurrentWeek && (
              <p className="mt-1 text-xs font-medium text-primary">
                Current week
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleNextWeek}
            aria-label="Next week"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:border-primary hover:text-primary"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* ACADEMIC TERM */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex min-w-0 items-start gap-2">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

            <div>
              <p className="text-xs text-muted">
                Working academic term
              </p>

              <p className="mt-1 text-sm font-medium text-foreground">
                {academicTerm?.name ??
                  "No academic term selected"}
              </p>

              {academicTerm && (
                <p className="mt-1 text-xs text-muted">
                  {formatAcademicTermDate(
                    academicTerm.startDate
                  )}
                  {" – "}
                  {formatAcademicTermDate(
                    academicTerm.endDate
                  )}
                </p>
              )}
            </div>
          </div>

          {academicTerm && (
            <button
              type="button"
              onClick={handleAcademicTermStart}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-primary hover:border-primary"
            >
              Go to term start
            </button>
          )}
        </div>
      </header>

      {/* ACADEMIC TERM NOTICES */}

      {!academicTerm && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <div>
            <p className="text-sm font-semibold text-foreground">
              Availability-only calendar
            </p>

            <p className="mt-1 text-sm text-muted">
              No working academic term is selected.
              Academic classes are not included.
              Availability rules remain applicable.
            </p>
          </div>
        </div>
      )}

      {academicTerm &&
        !hasAcademicTermDatesInWeek && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Outside the working academic term
              </p>

              <p className="mt-1 text-sm text-muted">
                Availability rules continue to apply
                according to their own effective dates.
              </p>
            </div>
          </div>
        )}

      {isPartialAcademicWeek && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <p className="text-sm text-muted">
            This week partially overlaps the working
            academic term. Classes appear only on eligible
            term dates. Availability rules may appear on
            any date.
          </p>
        </div>
      )}

      {/* WEEKLY SUMMARY */}

      <CommitmentCalendarSummary
        summary={summary}
      />

      {/* CALENDAR FILTERS */}

      <CommitmentCalendarFilters
        filters={filters}
        events={commitmentEvents}
        onChange={setFilters}
      />

      {/* HIDDEN HARD CONSTRAINT WARNING */}

      {hasHiddenHardConstraints && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>
            <p className="text-sm font-semibold text-foreground">
              Hard constraints are hidden
            </p>

            <p className="mt-1 text-sm text-muted">
              Some academic or unavailable events are
              hidden by your filters. They remain included
              in blocked-time calculations and scheduling
              constraint evaluations.
            </p>
          </div>
        </div>
      )}

      {/* COMBINED CALENDAR */}

      <div
        tabIndex={0}
        role="region"
        aria-label="Scrollable weekly commitment calendar"
        className="min-w-0 overflow-x-auto"
      >
        <div
          className="space-y-4"
          style={{
            minWidth: `${calendarMinimumWidth}px`,
          }}
        >
          <AllDayCommitments
            week={displayWeek}
            events={visibleEvents}
            dayColumnWidth={dayColumnWidth}
            timeColumnWidth={TIME_COLUMN_WIDTH}
            showWhenEmpty={false}
          />

          <WeeklyCalendar
            week={displayWeek}
            events={timedEvents}
            hourHeight={HOUR_HEIGHT}
            dayColumnWidth={dayColumnWidth}
            defaultStartMinute={DEFAULT_START_MINUTE}
            defaultEndMinute={DEFAULT_END_MINUTE}
            eventColors={eventColors}
            emptyMessage={
              allEventsHidden
                ? "All commitments are hidden by your filters."
                : "No visible timed commitments for this week."
            }
          />
        </div>
      </div>

      {/* OVERLAP EXPLANATION */}

      {timedEvents.length > 1 && (
        <p className="px-1 text-xs leading-relaxed text-muted">
          Overlap indicators identify simultaneous calendar
          events. Overlapping preferences do not necessarily
          represent scheduling conflicts.
        </p>
      )}

      {/* EMPTY WEEK */}

      {commitmentEvents.length === 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

          <div>
            <p className="text-sm font-semibold text-foreground">
              No recorded commitments
            </p>

            <p className="mt-1 text-sm text-muted">
              No commitments occur during this week.
              This does not necessarily mean the athlete
              is available.
            </p>
          </div>
        </div>
      )}

      {/* FILTERED EMPTY STATE */}

      {allEventsHidden && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
          <div>
            <p className="text-sm font-semibold text-foreground">
              All commitments are hidden
            </p>

            <p className="mt-1 text-sm text-muted">
              Enable calendar filters to display commitments.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setFilters({
                ...DEFAULT_COMMITMENT_FILTERS,
              })
            }
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Show all commitments
          </button>
        </div>
      )}

      {/* FOOTER */}

      <footer className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-muted">
        <span>
          Timezone: {timezone}
        </span>

        <span>
          {visibleEvents.length} of{" "}
          {commitmentEvents.length} commitments visible
        </span>
      </footer>
    </section>
  );
}