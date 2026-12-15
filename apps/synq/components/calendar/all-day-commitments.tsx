import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  CLASS_WEEKDAYS,
} from "@repo/supabase/types/class-schedules";

import {
  COMMITMENT_CATEGORY_LABELS,
  getAllDayCommitmentEvents,
  groupCommitmentEventsByDate,
} from "../../lib/athlete-commitment-calendar";

import type {
  AthleteCommitmentEvent,
  CommitmentCategory,
} from "../../lib/athlete-commitment-calendar";

import type {
  CalendarWeek,
} from "../../lib/weekly-calendar";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AllDayCommitmentsProps = {
  week: CalendarWeek;
  events: AthleteCommitmentEvent[];
  dayColumnWidth?: number;
  timeColumnWidth?: number;
  showWhenEmpty?: boolean;
};


// =========================================================
// CATEGORY CONFIGURATION
// =========================================================

type CommitmentDisplayConfig = {
  icon: LucideIcon;
  className: string;
};

const CATEGORY_CONFIG: Record<
  CommitmentCategory,
  CommitmentDisplayConfig
> = {
  academic: {
    icon: GraduationCap,
    className:
      "border-info/30 bg-info/10 text-info",
  },

  unavailable: {
    icon: Ban,
    className:
      "border-danger/30 bg-danger/10 text-danger",
  },

  preferred: {
    icon: CheckCircle2,
    className:
      "border-success/30 bg-success/10 text-success",
  },

  avoid: {
    icon: AlertTriangle,
    className:
      "border-warning/30 bg-warning/10 text-warning",
  },
};


// =========================================================
// CATEGORY SORT ORDER
// =========================================================

const CATEGORY_ORDER: Record<
  CommitmentCategory,
  number
> = {
  academic: 0,
  unavailable: 1,
  avoid: 2,
  preferred: 3,
};


// =========================================================
// SORT ALL-DAY EVENTS
// =========================================================

function sortAllDayEvents(
  events: AthleteCommitmentEvent[]
): AthleteCommitmentEvent[] {

  return [...events].sort(
    (first, second) => {

      return (

        Number(second.isHardConstraint) -
          Number(first.isHardConstraint) ||

        CATEGORY_ORDER[first.category] -
          CATEGORY_ORDER[second.category] ||

        (second.priority ?? 0) -
          (first.priority ?? 0) ||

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
// EVENT TOOLTIP
// =========================================================

function getEventDescription(
  event: AthleteCommitmentEvent
): string {

  const parts = [

    event.title,

    COMMITMENT_CATEGORY_LABELS[
      event.category
    ],

    "All day",

    event.isHardConstraint
      ? "Hard constraint"
      : "Soft preference",

  ];

  if (
    !event.isHardConstraint &&
    event.priority !== null
  ) {

    parts.push(
      `Priority ${event.priority}/5`
    );

  }

  return parts.join(" · ");

}


// =========================================================
// ALL-DAY EVENT CARD
// =========================================================

function AllDayCommitmentCard({
  event,
}: {
  event: AthleteCommitmentEvent;
}) {

  const config =
    CATEGORY_CONFIG[event.category];

  const Icon = config.icon;

  const description =
    getEventDescription(event);

  return (

    <div
      title={description}
      className={`
        min-w-0 rounded-md border
        px-2 py-1.5
        ${config.className}
      `}
    >

      <div className="
        flex min-w-0 items-start gap-1.5
      ">

        <Icon
          aria-hidden="true"
          className="
            mt-0.5 h-3.5 w-3.5 shrink-0
          "
        />

        <div className="min-w-0 flex-1">

          <p className="
            break-words text-xs
            font-semibold leading-tight
          ">

            {event.title}

          </p>

          <p className="
            mt-1 text-[10px]
            leading-tight opacity-80
          ">

            {
              COMMITMENT_CATEGORY_LABELS[
                event.category
              ]
            }

            {!event.isHardConstraint &&
              event.priority !== null && (

                <>
                  {" · P"}
                  {event.priority}
                </>

              )}

          </p>

        </div>

      </div>

    </div>

  );

}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function AllDayCommitments({
  week,
  events,
  dayColumnWidth = 140,
  timeColumnWidth = 76,
  showWhenEmpty = true,
}: AllDayCommitmentsProps) {

  // Only include all-day events belonging
  // to the currently displayed week.

  const weekDates = new Set(
    week.days.map((day) => day.date)
  );

  const allDayEvents =
    getAllDayCommitmentEvents(events)
      .filter((event) =>
        weekDates.has(event.date)
      );

  const groupedEvents =
    groupCommitmentEventsByDate(
      allDayEvents
    );

  const totalAllDayEvents =
    allDayEvents.length;

  if (
    totalAllDayEvents === 0 &&
    !showWhenEmpty
  ) {

    return null;

  }


  // =======================================================
  // GRID CONFIGURATION
  // =======================================================

  const gridTemplateColumns = [

    `${timeColumnWidth}px`,

    ...week.days.map(
      () => `minmax(${dayColumnWidth}px, 1fr)`
    ),

  ].join(" ");

  const minimumWidth =
    timeColumnWidth +
    week.days.length * dayColumnWidth;


  // =======================================================
  // COMPONENT RENDER
  // =======================================================

  return (

    <section
      aria-label="All-day commitments"
      className="
        overflow-hidden rounded-xl
        border border-border bg-surface
      "
    >

      {/* SECTION HEADER */}

      <header className="
        flex flex-wrap items-center
        justify-between gap-3
        border-b border-border
        px-4 py-3
      ">

        <div className="
          flex items-center gap-2
        ">

          <CalendarDays
            aria-hidden="true"
            className="
              h-4 w-4 text-primary
            "
          />

          <h3 className="
            text-sm font-semibold
            text-foreground
          ">

            All-day commitments

          </h3>

        </div>

        <span className="
          text-xs tabular-nums text-muted
        ">

          {totalAllDayEvents}

          {" "}

          {totalAllDayEvents === 1
            ? "commitment"
            : "commitments"}

        </span>

      </header>


      {/* HORIZONTALLY SCROLLABLE GRID */}

      <div className="overflow-x-auto">

        <div
          role="table"
          aria-label="Weekly all-day commitments"
          className="grid"
          style={{
            gridTemplateColumns,
            minWidth: `${minimumWidth}px`,
          }}
        >

          {/* WEEKDAY HEADER ROW */}

          <div
            role="row"
            className="contents"
          >

            <div
              role="columnheader"
              className="
                sticky left-0 z-10
                flex items-center
                justify-center
                border-b border-r
                border-border bg-surface
                px-2 py-3
              "
            >

              <span className="
                text-xs font-medium
                text-muted
              ">

                Date

              </span>

            </div>

            {week.days.map((day) => {

              const weekday =
                CLASS_WEEKDAYS.find(
                  (item) =>
                    item.value ===
                    day.dayOfWeek
                );

              const dayNumber = Number(
                day.date.slice(8, 10)
              );

              return (

                <div
                  key={day.date}
                  role="columnheader"
                  aria-label={
                    `${weekday?.label ?? ""} ${day.date}`
                  }
                  aria-current={
                    day.isToday
                      ? "date"
                      : undefined
                  }
                  className={`
                    flex flex-col
                    items-center justify-center
                    gap-1 border-b border-r
                    border-border px-2 py-3
                    last:border-r-0
                    ${
                      day.isToday
                        ? "bg-primary/5"
                        : "bg-surface"
                    }
                  `}
                >

                  <span className="
                    text-xs font-medium
                    text-muted
                  ">

                    {weekday?.shortLabel}

                  </span>

                  <span className={`
                    flex h-7 w-7
                    items-center justify-center
                    rounded-full text-sm
                    font-semibold tabular-nums
                    ${
                      day.isToday
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground"
                    }
                  `}>

                    {dayNumber}

                  </span>

                </div>

              );

            })}

          </div>


          {/* ALL-DAY EVENT ROW */}

          <div
            role="row"
            className="contents"
          >

            <div
              role="rowheader"
              className="
                sticky left-0 z-10
                flex items-start
                justify-center
                border-r border-border
                bg-surface px-2 py-4
              "
            >

              <span className="
                text-xs font-medium
                text-muted
              ">

                All day

              </span>

            </div>

            {week.days.map((day) => {

              const dayEvents =
                sortAllDayEvents(
                  groupedEvents.get(
                    day.date
                  ) ?? []
                );

              const isBlocked =
                dayEvents.some(
                  (event) =>
                    event.isHardConstraint
                );

              return (

                <div
                  key={day.date}
                  role="cell"
                  className={`
                    min-h-24 min-w-0
                    space-y-1.5
                    border-r border-border
                    p-2 last:border-r-0
                    ${
                      isBlocked
                        ? "bg-danger/5"
                        : day.isToday
                          ? "bg-primary/5"
                          : "bg-surface"
                    }
                  `}
                >

                  {/* FULL-DAY BLOCK INDICATOR */}

                  {isBlocked && (

                    <div className="
                      flex items-center
                      gap-1 px-1 py-0.5
                    ">

                      <Ban
                        aria-hidden="true"
                        className="
                          h-3 w-3 shrink-0
                          text-danger
                        "
                      />

                      <span className="
                        text-[10px]
                        font-semibold
                        text-danger
                      ">

                        Full day blocked

                      </span>

                    </div>

                  )}


                  {/* ALL-DAY EVENTS */}

                  {dayEvents.map((event) => (

                    <AllDayCommitmentCard
                      key={event.id}
                      event={event}
                    />

                  ))}


                  {/* EMPTY DAY */}

                  {dayEvents.length === 0 && (

                    <p className="
                      px-1 py-2 text-center
                      text-xs text-muted
                    ">

                      —

                    </p>

                  )}

                </div>

              );

            })}

          </div>

        </div>

      </div>


      {/* EMPTY WEEK NOTICE */}

      {totalAllDayEvents === 0 && (

        <footer className="
          border-t border-border
          px-4 py-3
        ">

          <p className="
            text-xs text-muted
          ">

            No all-day commitments are
            recorded for this week.

          </p>

        </footer>

      )}

    </section>

  );

}