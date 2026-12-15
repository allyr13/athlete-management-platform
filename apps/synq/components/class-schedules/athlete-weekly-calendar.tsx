"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";

import {
  formatClassDuration,
  formatClassTimeRange,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  addCalendarWeeks,
  canNavigateToNextWeek,
  canNavigateToPreviousWeek,
  formatCalendarDate,
  formatCalendarWeekRange,
  getCalendarWeek,
  getCalendarWeekStart,
  getCalendarTimeRange,
  getClassCalendarEvents,
  getInitialCalendarDate,
  getWeeklyCalendarSummary,
  positionCalendarEvents,
} from "../../lib/weekly-calendar";

import {
  WeeklyCalendar,
} from "../calendar/weekly-calendar";


// =========================================================
// TYPES
// =========================================================

type AthleteWeeklyCalendarProps = {
  meetings: ClassCalendarMeeting[];

  academicTermName: string;

  termStartDate: string;
  termEndDate: string;

  today: string;

  timezone: string;
};


// =========================================================
// STATISTIC CARD
// =========================================================

function WeeklyStatistic({
  label,
  value,
  warning = false,
}: {
  label: string;
  value: string | number;
  warning?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted">
        {label}
      </p>

      <p
        className={[
          "mt-2 text-xl font-semibold",
          "tabular-nums tracking-tight",

          warning
            ? "text-warning"
            : "text-foreground",
        ].join(" ")}
      >
        {value}
      </p>
    </div>
  );
}


// =========================================================
// COMPONENT
// =========================================================

export function AthleteWeeklyCalendar({
  meetings,

  academicTermName,

  termStartDate,
  termEndDate,

  today,

  timezone,
}: AthleteWeeklyCalendarProps) {


  // =======================================================
  // WEEK STATE
  // =======================================================

  const initialDate =
    getInitialCalendarDate(
      today,
      termStartDate,
      termEndDate
    );

  const initialWeekStart =
    getCalendarWeekStart(
      initialDate
    );

  const [
    selectedWeekStart,
    setSelectedWeekStart,
  ] = useState(initialWeekStart);


  // =======================================================
  // TERM BOUNDARIES
  // =======================================================

  const firstWeekStart =
    getCalendarWeekStart(
      termStartDate
    );

  const lastWeekStart =
    getCalendarWeekStart(
      termEndDate
    );

  const referenceDate =
    selectedWeekStart < firstWeekStart
      ? firstWeekStart

      : selectedWeekStart > lastWeekStart
        ? lastWeekStart

        : selectedWeekStart;


  // =======================================================
  // WEEK CALCULATIONS
  // =======================================================

  const week = useMemo(
    () =>
      getCalendarWeek(
        referenceDate,
        today,
        termStartDate,
        termEndDate
      ),

    [
      referenceDate,
      today,
      termStartDate,
      termEndDate,
    ]
  );

  const events = useMemo(
    () =>
      getClassCalendarEvents(
        meetings,
        week
      ),

    [meetings, week]
  );

  const positionedEvents = useMemo(
    () =>
      positionCalendarEvents(
        events,
        getCalendarTimeRange(events)
      ),

    [events]
  );

  const summary = useMemo(
    () =>
      getWeeklyCalendarSummary(
        positionedEvents
      ),

    [positionedEvents]
  );


  // =======================================================
  // NAVIGATION PERMISSIONS
  // =======================================================

  const canGoPrevious =
    canNavigateToPreviousWeek(
      referenceDate,
      termStartDate
    );

  const canGoNext =
    canNavigateToNextWeek(
      referenceDate,
      termEndDate
    );

  const isTodayWithinTerm =
    today >= termStartDate &&
    today <= termEndDate;

  const isInitialWeek =
    referenceDate ===
    initialWeekStart;

  const resetLabel =
    isTodayWithinTerm
      ? "Today"

      : today < termStartDate
        ? "First week"

        : "Last week";


  // =======================================================
  // NAVIGATION HANDLERS
  // =======================================================

  function goToPreviousWeek() {
    if (!canGoPrevious) {
      return;
    }

    setSelectedWeekStart(
      addCalendarWeeks(
        referenceDate,
        -1
      )
    );
  }

  function goToNextWeek() {
    if (!canGoNext) {
      return;
    }

    setSelectedWeekStart(
      addCalendarWeeks(
        referenceDate,
        1
      )
    );
  }

  function goToInitialWeek() {
    setSelectedWeekStart(
      initialWeekStart
    );
  }


  // =======================================================
  // WEEK INFORMATION
  // =======================================================

  const isPartialTermWeek =
    week.days.some(
      (day) =>
        !day.isWithinTerm
    );

  const overlappingEvents =
    positionedEvents.filter(
      (event) =>
        event.hasOverlap
    );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section className="min-w-0 space-y-4">

      {/* CALENDAR HEADER */}

      <header className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <div className="flex items-center gap-2">
            <CalendarRange className="size-5 text-primary" />

            <h2 className="text-lg font-semibold text-foreground">
              Weekly class schedule
            </h2>
          </div>

          <p className="mt-1 text-xs text-muted">
            {academicTermName}
          </p>

        </div>


        {/* NAVIGATION */}

        <div className="flex flex-wrap items-center gap-2">

          <button
            type="button"
            onClick={goToPreviousWeek}
            disabled={!canGoPrevious}
            aria-label="Previous week"
            title="Previous week"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>

          <button
            type="button"
            onClick={goToInitialWeek}
            disabled={isInitialWeek}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resetLabel}
          </button>

          <button
            type="button"
            onClick={goToNextWeek}
            disabled={!canGoNext}
            aria-label="Next week"
            title="Next week"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>

        </div>

      </header>


      {/* DISPLAYED WEEK */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">

        <div className="flex items-center gap-3">

          <CalendarDays className="size-5 shrink-0 text-primary" />

          <div aria-live="polite">

            <p className="text-sm font-semibold text-foreground">
              {formatCalendarWeekRange(
                week.startDate,
                week.endDate
              )}
            </p>

            <p className="mt-1 text-xs text-muted">
              {isPartialTermWeek
                ? "Partial academic term week"
                : "Academic term week"}
            </p>

          </div>

        </div>

        <div className="flex items-center gap-2 text-xs text-muted">

          <Clock className="size-3.5" />

          {timezone}

        </div>

      </div>


      {/* WEEKLY STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <WeeklyStatistic
          label="Class meetings"
          value={summary.totalEvents}
        />

        <WeeklyStatistic
          label="Scheduled class time"
          value={formatClassDuration(
            summary.totalScheduledMinutes
          )}
        />

        <WeeklyStatistic
          label="Days with classes"
          value={summary.daysWithEvents}
        />

        <WeeklyStatistic
          label="Overlapping meetings"
          value={summary.overlappingEvents}
          warning={
            summary.overlappingEvents > 0
          }
        />

      </div>


      {/* OVERLAP WARNING */}

      {summary.overlappingEvents > 0 && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">

          <div className="flex items-start gap-3">

            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold text-foreground">
                Overlapping class meetings
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                This week contains{" "}
                {summary.overlappingEvents}{" "}
                class meetings that overlap with
                another scheduled commitment.
              </p>

              <p className="mt-2 text-xs text-muted">

                Total scheduled time:{" "}

                <span className="font-semibold text-foreground">
                  {formatClassDuration(
                    summary.totalScheduledMinutes
                  )}
                </span>

              </p>

              <p className="mt-1 text-xs text-muted">

                Actual occupied time:{" "}

                <span className="font-semibold text-foreground">
                  {formatClassDuration(
                    summary.totalOccupiedMinutes
                  )}
                </span>

              </p>

              <details className="mt-3">

                <summary className="cursor-pointer text-xs font-semibold text-foreground">
                  View overlapping meetings
                </summary>

                <ul className="mt-3 space-y-2">

                  {overlappingEvents.map(
                    (event) => (
                      <li
                        key={event.id}
                        className="rounded-lg border border-warning/20 bg-surface p-3"
                      >

                        <p className="text-xs font-semibold text-foreground">
                          {event.title}

                          {event.subtitle &&
                            ` (${event.subtitle})`}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {formatCalendarDate(
                            event.date
                          )}

                          {" · "}

                          {formatClassTimeRange(
                            event.startTime,
                            event.endTime
                          )}
                        </p>

                      </li>
                    )
                  )}

                </ul>

              </details>

            </div>

          </div>

        </div>
      )}


      {/* WEEKLY CALENDAR */}

      <WeeklyCalendar
        week={week}
        events={events}
        emptyMessage="No class meetings are scheduled for this week."
      />


      {/* CALENDAR EXPLANATION */}

      <p className="text-xs leading-relaxed text-muted">
        This calendar displays recurring academic
        commitments based on their effective dates.
        Asynchronous courses without fixed meeting
        times are not displayed.
      </p>

    </section>
  );
}