"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Info,
  Users,
} from "lucide-react";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  addCalendarWeeks,
  formatCalendarMinute,
  formatCalendarWeekRange,
  getCalendarWeek,
  getCalendarWeekStart,
} from "../../lib/weekly-calendar";

import {
  buildTeamAvailabilityGrid,
  filterAvailabilityAthletesByPositions,
} from "../../lib/team-availability";

import type {
  TeamAvailabilityAthlete,
  TeamAvailabilityCell,
  TeamAvailabilityLevel,
} from "../../lib/team-availability";

import type {
  TeamAvailabilityPositionOption,
} from "../../lib/team-availability-context";

import {
  TeamAvailabilityIntervalDetails,
} from "./team-availability-interval-details";


// =========================================================
// COMPONENT TYPES
// =========================================================

type TeamAvailabilityHeatmapProps = {
  athletes: TeamAvailabilityAthlete[];

  meetings: ClassCalendarMeeting[];

  availability: AthleteAvailability[];

  positions: TeamAvailabilityPositionOption[];

  practiceGroups?: {
    id: string;
    name: string;
    athleteIds: string[];
  }[];

  academicTerm?: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;

  today: string;

  timezone: string;
};

type DisplayMode =
  | "count"
  | "percentage";

type IntervalSize =
  | 15
  | 30
  | 60;

type TimeRange =
  | "standard"
  | "extended"
  | "full";


// =========================================================
// CONFIGURATION
// =========================================================

const WEEKDAY_LABELS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

const TIME_RANGES: Record<
  TimeRange,
  {
    label: string;
    startMinute: number;
    endMinute: number;
  }
> = {
  standard: {
    label: "7 AM – 7 PM",
    startMinute: 420,
    endMinute: 1140,
  },

  extended: {
    label: "5 AM – 10 PM",
    startMinute: 300,
    endMinute: 1320,
  },

  full: {
    label: "Full day",
    startMinute: 0,
    endMinute: 1440,
  },
};

const LEVEL_STYLES: Record<
  TeamAvailabilityLevel,
  string
> = {
  none:
    "border-border bg-background text-muted",

  full:
    "border-green-800 bg-green-700 text-white",

  high:
    "border-lime-800 bg-lime-700 text-white",

  moderate:
    "border-yellow-700 bg-yellow-500 text-black",

  low:
    "border-orange-800 bg-orange-700 text-white",

  blocked:
    "border-red-800 bg-red-700 text-white",
};

const LEGEND_ITEMS: {
  level: TeamAvailabilityLevel;
  label: string;
  description: string;
}[] = [
  {
    level: "full",
    label: "Full",
    description: "100%",
  },
  {
    level: "high",
    label: "High",
    description: "75% to under 100%",
  },
  {
    level: "moderate",
    label: "Moderate",
    description: "50% to under 75%",
  },
  {
    level: "low",
    label: "Low",
    description: "Above 0% to under 50%",
  },
  {
    level: "blocked",
    label: "Blocked",
    description: "0%",
  },
];


// =========================================================
// FORMATTING
// =========================================================

function formatDayDate(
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
    new Date(`${date}T00:00:00Z`)
  );
}

function getCellLabel(
  cell: TeamAvailabilityCell,
  displayMode: DisplayMode
): string {
  if (cell.totalAthletes === 0) {
    return "—";
  }

  if (displayMode === "percentage") {
    if (cell.blockedCount === 0) {
      return "100%";
    }

    if (cell.unblockedCount === 0) {
      return "0%";
    }

    const percentage =
      cell.availabilityPercentage;

    if (percentage > 99) {
      return ">99%";
    }

    if (percentage < 1) {
      return "<1%";
    }

    return `${Math.floor(percentage)}%`;
  }

  return `${cell.unblockedCount}/${cell.totalAthletes}`;
}

function getCellAccessibilityLabel(
  cell: TeamAvailabilityCell
): string {
  return [
    cell.date,

    `${formatCalendarMinute(
      cell.startMinute
    )} to ${formatCalendarMinute(
      cell.endMinute
    )}`,

    `${cell.unblockedCount} of ${cell.totalAthletes} athletes without recorded hard conflicts`,

    `${cell.academicConflictCount} academic conflicts`,

    `${cell.unavailableConflictCount} unavailable conflicts`,
  ].join(". ");
}


// =========================================================
// STATISTIC CARD
// =========================================================

function StatisticCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm">

      <p className="text-xs font-medium text-muted">
        {label}
      </p>

      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        {description}
      </p>

    </div>
  );
}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function TeamAvailabilityHeatmap({
  athletes,
  meetings,
  availability,
  positions,
  practiceGroups = [],
  academicTerm = null,
  today,
  timezone,
}: TeamAvailabilityHeatmapProps) {

  // =======================================================
  // STATE
  // =======================================================

  const [
    selectedWeekStart,
    setSelectedWeekStart,
  ] = useState(
    () => getCalendarWeekStart(today)
  );

  const [selectedGroupId, setSelectedGroupId] = useState("");

  const [
    selectedPositionIds,
    setSelectedPositionIds,
  ] = useState<string[]>([]);

  const [
    intervalMinutes,
    setIntervalMinutes,
  ] = useState<IntervalSize>(30);

  const [
    timeRange,
    setTimeRange,
  ] = useState<TimeRange>("standard");

  const [
    displayMode,
    setDisplayMode,
  ] = useState<DisplayMode>("count");

  const [
    selectedCellId,
    setSelectedCellId,
  ] = useState<string | null>(null);


  // =======================================================
  // WEEK
  // =======================================================

  const currentWeekStart =
    getCalendarWeekStart(today);

  const isCurrentWeek =
    selectedWeekStart === currentWeekStart;

  const week = useMemo(() => {
    const calendarWeek =
      getCalendarWeek(
        selectedWeekStart,
        today,

        academicTerm?.startDate ??
          selectedWeekStart,

        academicTerm?.endDate ??
          selectedWeekStart
      );

    if (academicTerm) {
      return calendarWeek;
    }

    return {
      ...calendarWeek,

      days: calendarWeek.days.map(
        (day) => ({
          ...day,
          isWithinTerm: false,
        })
      ),
    };
  }, [
    selectedWeekStart,
    today,
    academicTerm,
  ]);


  // =======================================================
  // FILTERED ATHLETES
  // =======================================================

  const selectedGroup = practiceGroups.find(
    (group) => group.id === selectedGroupId
  );

  const groupAthletes = useMemo(() => {
    if (!selectedGroupId) return athletes;
    const ids = new Set(selectedGroup?.athleteIds ?? []);
    return athletes.filter((athlete) => ids.has(athlete.id));
  }, [athletes, selectedGroupId, selectedGroup]);

  const selectedAthletes = useMemo(
    () => filterAvailabilityAthletesByPositions(
      groupAthletes,
      selectedPositionIds
    ),
    [groupAthletes, selectedPositionIds]
  );


  // =======================================================
  // ACADEMIC MEETINGS
  // =======================================================

  const academicMeetings = useMemo(
    () =>
      academicTerm
        ? meetings
        : [],
    [
      academicTerm,
      meetings,
    ]
  );


  // =======================================================
  // HEATMAP GRID
  // =======================================================

  const selectedTimeRange =
    TIME_RANGES[timeRange];

  const grid = useMemo(
    () =>
      buildTeamAvailabilityGrid(
        selectedAthletes,
        academicMeetings,
        availability,
        week,
        {
          intervalMinutes,

          startMinute:
            selectedTimeRange.startMinute,

          endMinute:
            selectedTimeRange.endMinute,
        }
      ),
    [
      selectedAthletes,
      academicMeetings,
      availability,
      week,
      intervalMinutes,
      selectedTimeRange,
    ]
  );


  // =======================================================
  // SELECTED CELL
  // =======================================================

  const selectedCell = useMemo(
    () =>
      grid.rows
        .flatMap(
          (row) => row.cells
        )
        .find(
          (cell) =>
            cell.id === selectedCellId
        ) ?? null,
    [
      grid.rows,
      selectedCellId,
    ]
  );


  // =======================================================
  // COVERAGE
  // =======================================================

  const summary =
    grid.summary;

  const hasAcademicDates =
    academicTerm !== null &&
    week.days.some(
      (day) => day.isWithinTerm
    );

  const isPartialAcademicWeek =
    hasAcademicDates &&
    week.days.some(
      (day) => !day.isWithinTerm
    );

  const missingAcademicRecords =
    hasAcademicDates &&
    summary.athletesWithoutClasses > 0;


  // =======================================================
  // EVENT HANDLERS
  // =======================================================

  function navigateWeek(
    offset: number
  ): void {
    setSelectedWeekStart(
      (previous) =>
        addCalendarWeeks(
          previous,
          offset
        )
    );

    setSelectedCellId(null);
  }

  function goToCurrentWeek(): void {
    setSelectedWeekStart(
      currentWeekStart
    );

    setSelectedCellId(null);
  }

  function goToTermStart(): void {
    if (!academicTerm) {
      return;
    }

    setSelectedWeekStart(
      getCalendarWeekStart(
        academicTerm.startDate
      )
    );

    setSelectedCellId(null);
  }

  function togglePosition(
    positionId: string
  ): void {
    setSelectedPositionIds(
      (previous) =>
        previous.includes(positionId)
          ? previous.filter(
              (id) => id !== positionId
            )
          : [
              ...previous,
              positionId,
            ]
    );

    setSelectedCellId(null);
  }

  function clearPositions(): void {
    setSelectedPositionIds([]);
    setSelectedCellId(null);
  }

  function changeInterval(
    value: IntervalSize
  ): void {
    setIntervalMinutes(value);
    setSelectedCellId(null);
  }

  function changeTimeRange(
    value: TimeRange
  ): void {
    setTimeRange(value);
    setSelectedCellId(null);
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <section className="min-w-0 space-y-5">

      {/* WEEKLY HEADER */}

      <header className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div className="flex min-w-0 items-start gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">

              <CalendarDays className="h-5 w-5" />

            </div>

            <div className="min-w-0">

              <h2 className="text-lg font-semibold text-foreground">

                Weekly team availability

              </h2>

              <p className="mt-1 text-sm text-muted">

                Identify potential scheduling
                intervals across the selected athletes.

              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={goToCurrentWeek}
            disabled={isCurrentWeek}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-background disabled:opacity-50"
          >

            Today

          </button>

        </div>


        {/* WEEK NAVIGATION */}

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-2">

          <button
            type="button"
            onClick={() => navigateWeek(-1)}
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
                week.startDate,
                week.endDate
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
            onClick={() => navigateWeek(1)}
            aria-label="Next week"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:border-primary hover:text-primary"
          >

            <ChevronRight className="h-5 w-5" />

          </button>

        </div>


        {/* ACADEMIC TERM */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">

          <div className="flex items-start gap-2">

            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

            <div>

              <p className="text-xs text-muted">

                Working academic term

              </p>

              <p className="mt-1 text-sm font-medium text-foreground">

                {academicTerm?.name ??
                  "No academic term selected"}

              </p>

            </div>

          </div>

          {academicTerm && (

            <button
              type="button"
              onClick={goToTermStart}
              className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-primary hover:border-primary"
            >

              Go to term start

            </button>

          )}

        </div>

      </header>


      {/* ROSTER FILTERS */}

      <section className="space-y-4 rounded-xl border border-border bg-surface p-4">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-start gap-2">

            <Users className="mt-0.5 h-4 w-4 text-primary" />

            <div>

              <h3 className="text-sm font-semibold text-foreground">

                Roster selection

              </h3>

              <p className="mt-1 text-xs text-muted">

                Filter by practice group and roster positions.

              </p>

            </div>

          </div>

          <span className="text-xs font-medium text-primary">

            {selectedAthletes.length} of{" "}
            {athletes.length} athletes

          </span>

        </div>

        <label className="block space-y-2">
          <span className="block text-xs font-medium text-muted">
            Practice group
          </span>
          <select
            value={selectedGroupId}
            onChange={(event) => {
              setSelectedGroupId(event.target.value);
              setSelectedPositionIds([]);
              setSelectedCellId(null);
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground sm:max-w-sm"
          >
            <option value="">Entire team ({athletes.length})</option>
            {selectedGroupId && !selectedGroup && (
              <option value={selectedGroupId}>Group no longer available</option>
            )}
            {practiceGroups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name} ({group.athleteIds.length})
              </option>
            ))}
          </select>
        </label>

        <div
          role="group"
          aria-label="Filter athletes by position"
          className="flex flex-wrap gap-2"
        >

          <button
            type="button"
            aria-pressed={
              selectedPositionIds.length === 0
            }
            onClick={clearPositions}
            className={`
              rounded-lg border px-3 py-2
              text-xs font-medium
              transition-colors
              ${
                selectedPositionIds.length === 0
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted hover:text-foreground"
              }
            `}
          >

            All positions ({groupAthletes.length})

          </button>

          {positions.map((position) => {
            const isSelected =
              selectedPositionIds.includes(
                position.positionId
              );

            return (
              <button
                key={position.positionId}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  togglePosition(
                    position.positionId
                  )
                }
                title={position.name}
                className={`
                  rounded-lg border px-3 py-2
                  text-xs font-medium
                  transition-colors
                  ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted hover:text-foreground"
                  }
                `}
              >

                {position.abbreviation}

                {" ("}

                {filterAvailabilityAthletesByPositions(
                  groupAthletes, [position.positionId]
                ).length}

                {")"}

              </button>
            );
          })}

        </div>

        <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted">

          Within the selected group, athletes matching any selected position
          are included. Athletes with multiple
          positions are counted only once.

        </p>

      </section>


      {/* SUMMARY STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <StatisticCard
          label="Selected athletes"
          value={summary.totalAthletes}
          description="Unique current roster athletes"
        />

        <StatisticCard
          label="Fully unblocked intervals"
          value={summary.fullyUnblockedIntervals}
          description={`Of ${summary.totalIntervals} evaluated intervals`}
        />

        <StatisticCard
          label="Peak conflicts"
          value={summary.maximumBlockedAthletes}
          description="Maximum unique blocked athletes in one interval"
        />

        <StatisticCard
          label="Academic coverage"
          value={
            academicTerm
              ? `${Math.round(
                  summary.academicCoveragePercentage
                )}%`
              : "N/A"
          }
          description={
            academicTerm
              ? `${summary.athletesWithClasses} athletes with recorded courses`
              : "No working academic term selected"
          }
        />

      </div>


      {/* COVERAGE NOTICES */}

      {!academicTerm && (

        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">

          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>

            <p className="text-sm font-semibold text-foreground">

              Academic commitments are not included

            </p>

            <p className="mt-1 text-sm text-muted">

              Select a working academic term to include
              recorded class schedules. Availability
              rules remain applicable.

            </p>

          </div>

        </div>

      )}

      {academicTerm && !hasAcademicDates && (

        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <div>

            <p className="text-sm font-semibold text-foreground">

              Outside the working academic term

            </p>

            <p className="mt-1 text-sm text-muted">

              Academic classes from the selected term
              do not occur during this week.
              Availability rules continue to apply.

            </p>

          </div>

        </div>

      )}

      {isPartialAcademicWeek && (

        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <p className="text-sm text-muted">

            This week partially overlaps the working
            academic term. Academic commitments
            are included only on eligible dates.

          </p>

        </div>

      )}

      {missingAcademicRecords && (

        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">

          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

          <div>

            <p className="text-sm font-semibold text-foreground">

              Incomplete academic record coverage

            </p>

            <p className="mt-1 text-sm text-muted">

              {summary.athletesWithoutClasses} selected{" "}

              {summary.athletesWithoutClasses === 1
                ? "athlete has"
                : "athletes have"}

              {" "}no recorded academic courses for
              the working term. Additional conflicts
              may exist.

            </p>

          </div>

        </div>

      )}


      {/* HEATMAP SETTINGS */}

      <section className="space-y-4 rounded-xl border border-border bg-surface p-4">

        <div className="flex items-center gap-2">

          <Clock className="h-4 w-4 text-primary" />

          <h3 className="text-sm font-semibold text-foreground">

            Heatmap settings

          </h3>

        </div>

        <div className="grid gap-4 sm:grid-cols-3">

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">

              Interval size

            </span>

            <select
              value={intervalMinutes}
              onChange={(event) =>
                changeInterval(
                  Number(
                    event.target.value
                  ) as IntervalSize
                )
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >

              <option value={15}>
                15 minutes
              </option>

              <option value={30}>
                30 minutes
              </option>

              <option value={60}>
                60 minutes
              </option>

            </select>

          </label>

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">

              Time range

            </span>

            <select
              value={timeRange}
              onChange={(event) =>
                changeTimeRange(
                  event.target.value as TimeRange
                )
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >

              {Object.entries(
                TIME_RANGES
              ).map(([value, range]) => (

                <option
                  key={value}
                  value={value}
                >

                  {range.label}

                </option>

              ))}

            </select>

          </label>

          <label className="space-y-2">

            <span className="block text-xs font-medium text-muted">

              Display mode

            </span>

            <select
              value={displayMode}
              onChange={(event) =>
                setDisplayMode(
                  event.target.value as DisplayMode
                )
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >

              <option value="count">

                Athlete count

              </option>

              <option value="percentage">

                Percentage

              </option>

            </select>

          </label>

        </div>

      </section>


      {/* EMPTY ROSTER */}

      {selectedAthletes.length === 0 ? (

        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">

            <Users className="h-7 w-7" />

          </div>

          <h3 className="mt-4 text-lg font-semibold text-foreground">

            No athletes selected

          </h3>

          <p className="mt-2 max-w-md text-sm text-muted">

            Add athletes to the current roster
            or adjust the practice group and position filters.

          </p>

          {(selectedPositionIds.length > 0 || selectedGroupId) && (

            <button
              type="button"
              onClick={() => {
                setSelectedGroupId("");
                clearPositions();
              }}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >

              Show full team

            </button>

          )}

        </div>

      ) : (

        /* HEATMAP TABLE */

        <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">

          <div className="border-b border-border p-4">

            <h3 className="text-sm font-semibold text-foreground">

              Weekly availability heatmap

            </h3>

            <p className="mt-1 text-xs text-muted">

              Select a time interval to inspect
              individual athlete commitments.

            </p>

          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Scrollable team availability heatmap"
            className="max-h-[720px] overflow-auto"
          >

            <table className="w-full min-w-[820px] table-fixed border-separate border-spacing-0">

              <colgroup>

                <col className="w-[90px]" />

                {week.days.map((day) => (

                  <col
                    key={day.date}
                    className="w-[104px]"
                  />

                ))}

              </colgroup>

              <thead>

                <tr>

                  <th
                    scope="col"
                    className="sticky left-0 top-0 z-30 border-b border-r border-border bg-surface px-2 py-3 text-xs font-semibold text-muted"
                  >

                    Time

                  </th>

                  {week.days.map(
                    (day, index) => (

                      <th
                        key={day.date}
                        scope="col"
                        className={`
                          sticky top-0 z-20
                          border-b border-r border-border
                          px-2 py-3 text-center
                          last:border-r-0
                          ${
                            day.isToday
                              ? "bg-primary text-primary-foreground"
                              : "bg-surface text-foreground"
                          }
                        `}
                      >

                        <p className="text-xs font-semibold">

                          {WEEKDAY_LABELS[index]}

                        </p>

                        <p className="mt-1 text-xs opacity-80">

                          {formatDayDate(
                            day.date
                          )}

                        </p>

                        {academicTerm &&
                          !day.isWithinTerm && (

                            <p className="mt-1 text-[10px] opacity-70">

                              Outside term

                            </p>

                          )}

                      </th>

                    )
                  )}

                </tr>

              </thead>

              <tbody>

                {grid.rows.map((row) => (

                  <tr key={row.startMinute}>

                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-r border-border bg-surface px-2 py-2 text-right text-[11px] font-medium text-muted"
                    >

                      {formatCalendarMinute(
                        row.startMinute
                      )}

                    </th>

                    {row.cells.map((cell) => {
                      const isSelected =
                        selectedCellId === cell.id;

                      return (
                        <td
                          key={cell.id}
                          className="border-b border-r border-border p-1 last:border-r-0"
                        >

                          <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={
                              getCellAccessibilityLabel(
                                cell
                              )
                            }
                            title={
                              getCellAccessibilityLabel(
                                cell
                              )
                            }
                            onClick={() =>
                              setSelectedCellId(
                                (previous) =>
                                  previous === cell.id
                                    ? null
                                    : cell.id
                              )
                            }
                            className={`
                              flex min-h-9 w-full
                              items-center justify-center
                              rounded-md border px-1 py-2
                              text-xs font-semibold
                              tabular-nums
                              transition-opacity
                              hover:opacity-80
                              focus-visible:outline
                              focus-visible:outline-2
                              focus-visible:outline-offset-2
                              focus-visible:outline-info
                              ${LEVEL_STYLES[cell.level]}
                              ${
                                isSelected
                                  ? "ring-2 ring-info ring-offset-1"
                                  : ""
                              }
                            `}
                          >

                            {getCellLabel(
                              cell,
                              displayMode
                            )}

                          </button>

                        </td>
                      );
                    })}

                  </tr>

                ))}

              </tbody>

            </table>

          </div>


          {/* LEGEND */}

          <div className="space-y-3 border-t border-border p-4">

            <div className="flex flex-wrap gap-x-5 gap-y-3">

              {LEGEND_ITEMS.map((item) => (

                <div
                  key={item.level}
                  className="flex items-center gap-2"
                >

                  <span
                    aria-hidden="true"
                    className={`
                      h-4 w-4 shrink-0 rounded border
                      ${LEVEL_STYLES[item.level]}
                    `}
                  />

                  <div>

                    <p className="text-xs font-medium text-foreground">

                      {item.label}

                    </p>

                    <p className="text-[10px] text-muted">

                      {item.description}

                    </p>

                  </div>

                </div>

              ))}

            </div>

            <p className="text-xs leading-relaxed text-muted">

              Colors represent the percentage of
              selected athletes without recorded
              hard conflicts during the entire
              interval.

            </p>

          </div>

        </section>

      )}


      {/* SELECTED INTERVAL DETAILS */}

      {selectedCell &&
        selectedAthletes.length > 0 && (

          <TeamAvailabilityIntervalDetails
            key={selectedCell.id}
            athletes={selectedAthletes}
            meetings={academicMeetings}
            availability={availability}
            week={week}
            cell={selectedCell}
            onClose={() =>
              setSelectedCellId(null)
            }
          />

        )}


      {/* FOOTER */}

      <footer className="space-y-2 px-1">

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">

          <span>

            Timezone: {timezone}

          </span>

          <span>

            {intervalMinutes}-minute intervals

          </span>

        </div>

        <p className="text-xs leading-relaxed text-muted">

          Unblocked intervals represent the absence
          of recorded hard scheduling conflicts.
          They do not establish confirmed athlete
          availability.

        </p>

      </footer>

    </section>
  );
}