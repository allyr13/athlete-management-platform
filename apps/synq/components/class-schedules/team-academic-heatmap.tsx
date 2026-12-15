"use client";

import {
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  AlertTriangle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Users,
  X,
} from "lucide-react";

import {
  formatClassWeekday,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  addCalendarWeeks,
  canNavigateToNextWeek,
  canNavigateToPreviousWeek,
  formatCalendarDate,
  formatCalendarMinute,
  formatCalendarWeekRange,
  getCalendarWeek,
  getCalendarWeekStart,
  getInitialCalendarDate,
} from "../../lib/weekly-calendar";

import {
  buildAcademicCommitmentGrid,
} from "../../lib/team-academic-commitments";

import type {
  AcademicCommitmentAthlete,
  AcademicCommitmentLevel,
  AcademicCommitmentCell,
} from "../../lib/team-academic-commitments";


// =========================================================
// TYPES
// =========================================================

type TeamAcademicHeatmapProps = {
  athletes: AcademicCommitmentAthlete[];

  meetings: ClassCalendarMeeting[];

  academicTermName: string;

  termStartDate: string;
  termEndDate: string;

  today: string;

  timezone: string;
};

type PositionOption = {
  id: string;
  name: string;
  abbreviation: string;
  sortOrder: number;
};


// =========================================================
// HEATMAP COLORS
// =========================================================

const COMMITMENT_STYLES: Record<
  AcademicCommitmentLevel,
  string
> = {
  none:
    "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",

  low:
    "bg-emerald-200 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100",

  moderate:
    "bg-yellow-200 text-yellow-950 dark:bg-yellow-800 dark:text-yellow-100",

  high:
    "bg-orange-300 text-orange-950 dark:bg-orange-800 dark:text-orange-100",

  "very-high":
    "bg-red-600 text-white dark:bg-red-700",
};

const LEGEND: {
  level: AcademicCommitmentLevel;
  label: string;
}[] = [
  {
    level: "none",
    label: "0%",
  },
  {
    level: "low",
    label: "1–25%",
  },
  {
    level: "moderate",
    label: ">25–50%",
  },
  {
    level: "high",
    label: ">50–75%",
  },
  {
    level: "very-high",
    label: ">75%",
  },
];


// =========================================================
// POSITION OPTIONS
// =========================================================

function getPositionOptions(
  athletes: AcademicCommitmentAthlete[]
): PositionOption[] {

  const positions =
    new Map<string, PositionOption>();

  for (const athlete of athletes) {

    for (const position of athlete.positions) {

      positions.set(
        position.positionId,
        {
          id: position.positionId,

          name: position.name,

          abbreviation:
            position.abbreviation,

          sortOrder:
            position.sortOrder,
        }
      );

    }

  }

  return [...positions.values()].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name)
  );
}


// =========================================================
// STATISTIC CARD
// =========================================================

function HeatmapStatistic({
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
          "tabular-nums",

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
// ATHLETE LIST
// =========================================================

function CommitmentAthleteList({
  athletes,
  emptyMessage,
}: {
  athletes: AcademicCommitmentAthlete[];
  emptyMessage: string;
}) {

  if (athletes.length === 0) {

    return (
      <p className="rounded-lg bg-background p-3 text-xs text-muted">
        {emptyMessage}
      </p>
    );

  }

  return (
    <ul className="max-h-72 space-y-2 overflow-y-auto">

      {[...athletes]
        .sort(
          (a, b) =>
            a.displayName.localeCompare(
              b.displayName
            )
        )
        .map(
          (athlete) => (

            <li key={athlete.id}>

              <Link
                href={`/class-schedules/${athlete.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 transition hover:border-primary"
              >

                <div className="min-w-0">

                  <p className="wrap-break-word text-xs font-semibold text-foreground">

                    {athlete.jerseyNumber &&
                      `#${athlete.jerseyNumber} `}

                    {athlete.displayName}

                  </p>

                  <p className="mt-1 text-[11px] text-muted">

                    {athlete.positions
                      .map(
                        (position) =>
                          position.abbreviation
                      )
                      .join(" / ") ||
                      "No assigned positions"}

                  </p>

                </div>

                {!athlete.hasClasses && (

                  <span className="shrink-0 text-[10px] font-medium text-warning">
                    No courses
                  </span>

                )}

              </Link>

            </li>

          )
        )}

    </ul>
  );
}


// =========================================================
// SELECTED INTERVAL DETAILS
// =========================================================

function AcademicIntervalDetails({
  cell,
  athletes,
  onClose,
}: {
  cell: AcademicCommitmentCell;

  athletes: AcademicCommitmentAthlete[];

  onClose: () => void;
}) {

  const committedIds =
    new Set(
      cell.committedAthleteIds
    );

  const unblockedIds =
    new Set(
      cell.unblockedAthleteIds
    );

  const committedAthletes =
    athletes.filter(
      (athlete) =>
        committedIds.has(
          athlete.id
        )
    );

  const unblockedAthletes =
    athletes.filter(
      (athlete) =>
        unblockedIds.has(
          athlete.id
        )
    );

  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">

      {/* HEADER */}

      <div className="flex items-start justify-between gap-3">

        <div>

          <h3 className="text-base font-semibold text-foreground">
            Academic commitment details
          </h3>

          <p className="mt-1 text-xs text-muted">

            {formatCalendarDate(
              cell.date
            )}

            {" · "}

            {formatCalendarMinute(
              cell.startMinute
            )}

            {" – "}

            {formatCalendarMinute(
              cell.endMinute
            )}

          </p>

        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close interval details"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-muted transition hover:text-foreground"
        >

          <X className="size-4" />

        </button>

      </div>


      {/* INTERVAL STATISTICS */}

      <div className="grid grid-cols-2 gap-3">

        <HeatmapStatistic
          label="Athletes with classes"
          value={cell.committedCount}
          warning={cell.committedCount > 0}
        />

        <HeatmapStatistic
          label="No recorded class conflict"
          value={cell.unblockedCount}
        />

      </div>


      {/* ATHLETE DETAILS */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

        <div className="min-w-0 space-y-3">

          <h4 className="text-sm font-semibold text-foreground">

            Athletes with classes

            {" "}({committedAthletes.length})

          </h4>

          <CommitmentAthleteList
            athletes={committedAthletes}
            emptyMessage="No recorded classes overlap this interval."
          />

        </div>

        <div className="min-w-0 space-y-3">

          <h4 className="text-sm font-semibold text-foreground">

            No recorded class conflict

            {" "}({unblockedAthletes.length})

          </h4>

          <CommitmentAthleteList
            athletes={unblockedAthletes}
            emptyMessage="Every selected athlete has a recorded class conflict."
          />

        </div>

      </div>


      {/* AVAILABILITY LIMITATION */}

      <div className="flex items-start gap-2 rounded-lg bg-background p-3">

        <Info className="mt-0.5 size-4 shrink-0 text-muted" />

        <p className="text-xs leading-relaxed text-muted">
          No recorded class conflict does not
          guarantee athlete availability.
          Other commitments and incomplete
          academic schedules may affect
          availability.
        </p>

      </div>

    </section>
  );
}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function TeamAcademicHeatmap({
  athletes,

  meetings,

  academicTermName,

  termStartDate,
  termEndDate,

  today,

  timezone,
}: TeamAcademicHeatmapProps) {


  // =======================================================
  // INITIAL WEEK
  // =======================================================

  const initialWeekStart =
    getCalendarWeekStart(
      getInitialCalendarDate(
        today,
        termStartDate,
        termEndDate
      )
    );


  // =======================================================
  // COMPONENT STATE
  // =======================================================

  const [
    selectedWeekStart,
    setSelectedWeekStart,
  ] = useState(initialWeekStart);

  const [
    positionId,
    setPositionId,
  ] = useState("all");

  const [
    selectedCellId,
    setSelectedCellId,
  ] = useState<string | null>(null);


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
  // POSITION FILTERING
  // =======================================================

  const positionOptions =
    useMemo(
      () => getPositionOptions(athletes),
      [athletes]
    );

  const selectedAthletes =
    useMemo(
      () => {

        if (positionId === "all") {
          return athletes;
        }

        return athletes.filter(
          (athlete) =>
            athlete.positions.some(
              (position) =>
                position.positionId ===
                positionId
            )
        );

      },

      [athletes, positionId]
    );


  // =======================================================
  // WEEK CALCULATIONS
  // =======================================================

  const week =
    useMemo(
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


  // =======================================================
  // HEATMAP CALCULATIONS
  // =======================================================

  const grid =
    useMemo(
      () =>
        buildAcademicCommitmentGrid(
          selectedAthletes,
          meetings,
          week
        ),

      [
        selectedAthletes,
        meetings,
        week,
      ]
    );

  const { summary } = grid;

  const selectedCell =
    grid.rows
      .flatMap(
        (row) => row.cells
      )
      .find(
        (cell) =>
          cell.id === selectedCellId &&
          cell.isWithinTerm &&
          cell.totalAthletes > 0
      ) ?? null;


  // =======================================================
  // NAVIGATION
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

  const resetLabel =
    today < termStartDate

      ? "First week"

      : today > termEndDate

        ? "Last week"

        : "Today";

  function changeWeek(
    direction: -1 | 1
  ) {

    if (
      direction === -1 &&
      !canGoPrevious
    ) {
      return;
    }

    if (
      direction === 1 &&
      !canGoNext
    ) {
      return;
    }

    setSelectedWeekStart(
      addCalendarWeeks(
        referenceDate,
        direction
      )
    );

    setSelectedCellId(null);

  }

  function resetWeek() {

    setSelectedWeekStart(
      initialWeekStart
    );

    setSelectedCellId(null);

  }


  // =======================================================
  // SHARED STYLES
  // =======================================================

  const navigationButtonClass =
    "inline-flex size-9 items-center " +
    "justify-center rounded-lg border " +
    "border-border bg-surface " +
    "text-foreground transition " +
    "hover:border-primary hover:text-primary " +
    "disabled:cursor-not-allowed " +
    "disabled:opacity-40";


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section className="min-w-0 space-y-4">

      {/* SECTION HEADER */}

      <header className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <div className="flex items-center gap-2">

            <CalendarRange className="size-5 text-primary" />

            <h2 className="text-lg font-semibold text-foreground">
              Team academic commitments
            </h2>

          </div>

          <p className="mt-1 text-sm text-muted">
            Visualize recorded academic conflicts
            across the selected athletes.
          </p>

        </div>

        <div className="flex items-center gap-2">

          <button
            type="button"
            aria-label="Previous week"
            disabled={!canGoPrevious}
            onClick={() => changeWeek(-1)}
            className={navigationButtonClass}
          >

            <ChevronLeft className="size-4" />

          </button>

          <button
            type="button"
            onClick={resetWeek}
            disabled={
              referenceDate ===
              initialWeekStart
            }
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:opacity-40"
          >

            {resetLabel}

          </button>

          <button
            type="button"
            aria-label="Next week"
            disabled={!canGoNext}
            onClick={() => changeWeek(1)}
            className={navigationButtonClass}
          >

            <ChevronRight className="size-4" />

          </button>

        </div>

      </header>


      {/* WEEK AND POSITION FILTER */}

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">

        <div>

          <p className="text-xs font-medium text-muted">
            Displayed week
          </p>

          <p
            aria-live="polite"
            className="mt-1 text-sm font-semibold text-foreground"
          >

            {formatCalendarWeekRange(
              week.startDate,
              week.endDate
            )}

          </p>

          <p className="mt-1 text-xs text-muted">
            {academicTermName}
          </p>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted">

            <Clock className="size-3.5" />

            {timezone}

          </div>

        </div>

        <div>

          <label
            htmlFor="academic-heatmap-position"
            className="mb-1.5 block text-xs font-medium text-foreground"
          >
            Filter by position
          </label>

          <select
            id="academic-heatmap-position"
            value={positionId}
            onChange={(event) => {

              setPositionId(
                event.target.value
              );

              setSelectedCellId(null);

            }}
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          >

            <option value="all">
              Entire team
            </option>

            {positionOptions.map(
              (position) => (

                <option
                  key={position.id}
                  value={position.id}
                >

                  {position.name}

                  {" "}({position.abbreviation})

                </option>

              )
            )}

          </select>

        </div>

      </div>


      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <HeatmapStatistic
          label="Selected athletes"
          value={summary.totalAthletes}
        />

        <HeatmapStatistic
          label="Course coverage"
          value={
            summary.totalAthletes > 0
              ? `${Math.round(
                  summary.coveragePercentage
                )}%`
              : "—"
          }
        />

        <HeatmapStatistic
          label="Athletes without courses"
          value={
            summary.athletesWithoutClasses
          }
          warning={
            summary.athletesWithoutClasses > 0
          }
        />

        <HeatmapStatistic
          label="Peak academic conflicts"
          value={
            summary.maximumCommittedAthletes
          }
        />

      </div>


      {/* INCOMPLETE COVERAGE WARNING */}

      {summary.athletesWithoutClasses > 0 && (

        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4">

          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />

          <div>

            <p className="text-sm font-semibold text-foreground">
              Incomplete academic coverage
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">

              {summary.athletesWithoutClasses}

              {" "}selected athletes have no
              recorded academic courses.
              This heatmap may underestimate
              actual academic conflicts.

            </p>

          </div>

        </div>

      )}


      {/* EMPTY ATHLETE STATE */}

      {summary.totalAthletes === 0 ? (

        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-12 text-center">

          <Users className="mx-auto size-8 text-muted" />

          <h3 className="mt-3 text-base font-semibold text-foreground">
            No selected athletes
          </h3>

          <p className="mt-2 text-sm text-muted">
            Add roster athletes or adjust
            the selected position.
          </p>

        </div>

      ) : (

        <>

          {/* HEATMAP */}

          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">

            <div
              role="region"
              aria-label="Scrollable academic commitment heatmap"
              tabIndex={0}
              className="max-h-[70dvh] overflow-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-primary"
            >

              <table className="w-full min-w-[760px] border-separate border-spacing-0">

                {/* DAY HEADERS */}

                <thead className="sticky top-0 z-30 bg-surface">

                  <tr>

                    <th
                      scope="col"
                      className="sticky left-0 z-40 w-24 border-b border-r border-border bg-surface p-3 text-xs font-medium text-muted"
                    >
                      Time
                    </th>

                    {week.days.map(
                      (day) => (

                        <th
                          key={day.date}
                          scope="col"
                          aria-current={
                            day.isToday
                              ? "date"
                              : undefined
                          }
                          className={[
                            "min-w-20 border-b",
                            "border-border px-2 py-3",
                            "text-center",

                            day.isToday
                              ? "bg-primary-soft text-primary"

                              : "bg-surface text-foreground",
                          ].join(" ")}
                        >

                          <p className="text-xs font-semibold">

                            {formatClassWeekday(
                              day.dayOfWeek,
                              true
                            )}

                          </p>

                          <p className="mt-1 text-[11px] font-normal text-muted">

                            {formatCalendarDate(
                              day.date
                            )}

                          </p>

                        </th>

                      )
                    )}

                  </tr>

                </thead>


                {/* INTERVAL ROWS */}

                <tbody>

                  {grid.rows.map(
                    (row) => (

                      <tr key={row.startMinute}>

                        <th
                          scope="row"
                          className="sticky left-0 z-20 whitespace-nowrap border-r border-border bg-surface px-3 py-1 text-right text-[11px] font-medium text-muted"
                        >

                          {formatCalendarMinute(
                            row.startMinute
                          )}

                        </th>

                        {row.cells.map(
                          (cell) => (

                            <td
                              key={cell.id}
                              className="p-0.5"
                            >

                              <button
                                type="button"
                                disabled={
                                  !cell.isWithinTerm
                                }
                                aria-pressed={
                                  selectedCellId ===
                                  cell.id
                                }
                                aria-label={
                                  `${formatCalendarDate(
                                    cell.date
                                  )}, ` +

                                  `${formatCalendarMinute(
                                    cell.startMinute
                                  )} to ` +

                                  `${formatCalendarMinute(
                                    cell.endMinute
                                  )}: ` +

                                  (
                                    cell.isWithinTerm

                                      ? `${cell.committedCount} of ${cell.totalAthletes} athletes have recorded classes`

                                      : "Outside academic term"
                                  )
                                }
                                title={
                                  cell.isWithinTerm

                                    ? `${cell.committedCount} of ${cell.totalAthletes} athletes have classes`

                                    : "Outside academic term"
                                }
                                onClick={() =>
                                  setSelectedCellId(
                                    cell.id
                                  )
                                }
                                className={[
                                  "flex h-8 w-full",
                                  "items-center justify-center",
                                  "rounded-md text-xs",
                                  "font-semibold tabular-nums",
                                  "transition",

                                  cell.isWithinTerm

                                    ? COMMITMENT_STYLES[
                                        cell.level
                                      ]

                                    : "cursor-not-allowed bg-background text-muted",

                                  cell.isWithinTerm
                                    ? "hover:ring-2 hover:ring-inset hover:ring-primary/60"
                                    : "",

                                  selectedCellId === cell.id
                                    ? "ring-2 ring-inset ring-primary"
                                    : "",
                                ].join(" ")}
                              >

                                {cell.isWithinTerm
                                  ? cell.committedCount
                                  : "—"}

                              </button>

                            </td>

                          )
                        )}

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>


            {/* LEGEND */}

            <div className="space-y-3 border-t border-border bg-background p-4">

              <p className="text-xs font-medium text-foreground">
                Percentage of selected athletes
                with recorded classes
              </p>

              <div className="flex flex-wrap gap-x-4 gap-y-2">

                {LEGEND.map(
                  (item) => (

                    <div
                      key={item.level}
                      className="flex items-center gap-2"
                    >

                      <span
                        className={[
                          "h-3 w-6 rounded",

                          COMMITMENT_STYLES[
                            item.level
                          ],
                        ].join(" ")}
                      />

                      <span className="text-xs text-muted">
                        {item.label}
                      </span>

                    </div>

                  )
                )}

              </div>

              <p className="text-xs leading-relaxed text-muted">
                Select any 30-minute interval
                to inspect the affected athletes.
                Each cell counts unique athletes,
                not individual class meetings.
              </p>

            </div>

          </div>


          {/* SELECTED INTERVAL DETAILS */}

          {selectedCell && (

            <AcademicIntervalDetails
              cell={selectedCell}
              athletes={selectedAthletes}
              onClose={() =>
                setSelectedCellId(null)
              }
            />

          )}

        </>

      )}


      {/* FOOTER */}

      <div className="flex items-start gap-2">

        <Info className="mt-0.5 size-4 shrink-0 text-muted" />

        <p className="text-xs leading-relaxed text-muted">
          Academic commitments are only one
          component of athlete availability.
          This visualization does not account
          for practices, lifts, travel, personal
          restrictions, or unrecorded classes.
        </p>

      </div>

    </section>
  );
}