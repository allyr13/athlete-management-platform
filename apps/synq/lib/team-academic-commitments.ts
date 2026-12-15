import {
  classTimeToSeconds,
  isClassMeetingOnDate,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import type {
  CalendarWeek,
} from "./weekly-calendar";


// =========================================================
// CONSTANTS
// =========================================================

export const ACADEMIC_INTERVAL_MINUTES = 30;

export const DEFAULT_ACADEMIC_START_MINUTE = 7 * 60;

export const DEFAULT_ACADEMIC_END_MINUTE = 19 * 60;


// =========================================================
// TYPES
// =========================================================

export type AcademicCommitmentAthlete = {
  id: string;
  displayName: string;
  jerseyNumber: string | null;
  hasClasses: boolean;

  positions: {
    positionId: string;
    name: string;
    abbreviation: string;
    sortOrder: number;
  }[];
};

export type AcademicCommitmentLevel =
  | "none"
  | "low"
  | "moderate"
  | "high"
  | "very-high";

export type AcademicCommitmentCell = {
  id: string;
  date: string;

  startMinute: number;
  endMinute: number;

  isWithinTerm: boolean;

  totalAthletes: number;

  committedAthleteIds: string[];
  unblockedAthleteIds: string[];

  committedCount: number;
  unblockedCount: number;

  commitmentPercentage: number;

  level: AcademicCommitmentLevel;
};

export type AcademicCommitmentRow = {
  startMinute: number;
  endMinute: number;

  cells: AcademicCommitmentCell[];
};

export type AcademicCommitmentSummary = {
  totalAthletes: number;
  athletesWithClasses: number;
  athletesWithoutClasses: number;

  coveragePercentage: number;

  totalIntervals: number;
  intervalsWithoutConflicts: number;

  maximumCommittedAthletes: number;
};

export type AcademicCommitmentGrid = {
  rows: AcademicCommitmentRow[];

  startMinute: number;
  endMinute: number;

  intervalMinutes: number;

  summary: AcademicCommitmentSummary;
};

type AcademicMeetingInterval = {
  athleteId: string;

  startMinute: number;
  endMinute: number;
};


// =========================================================
// COMMITMENT LEVEL
// =========================================================

export function getAcademicCommitmentLevel(
  percentage: number
): AcademicCommitmentLevel {

  if (percentage <= 0) {
    return "none";
  }

  if (percentage <= 25) {
    return "low";
  }

  if (percentage <= 50) {
    return "moderate";
  }

  if (percentage <= 75) {
    return "high";
  }

  return "very-high";
}


// =========================================================
// INTERVAL OVERLAP
// =========================================================

export function doAcademicIntervalsOverlap(
  firstStart: number,
  firstEnd: number,

  secondStart: number,
  secondEnd: number
): boolean {

  return (
    firstStart < secondEnd &&
    secondStart < firstEnd
  );
}


// =========================================================
// MEETINGS BY DATE
// =========================================================

function getAcademicMeetingsByDate(
  meetings: ClassCalendarMeeting[],
  week: CalendarWeek,
  athleteIds: Set<string>
): Map<string, AcademicMeetingInterval[]> {

  const meetingsByDate =
    new Map<string, AcademicMeetingInterval[]>();

  const selectedMeetings =
    meetings.filter(
      (meeting) =>
        athleteIds.has(
          meeting.teamAthleteId
        )
    );

  for (const day of week.days) {

    const intervals:
      AcademicMeetingInterval[] = [];

    if (!day.isWithinTerm) {

      meetingsByDate.set(
        day.date,
        intervals
      );

      continue;
    }

    for (const meeting of selectedMeetings) {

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
        endMinute > 1440 ||
        endMinute <= startMinute
      ) {
        continue;
      }

      intervals.push({
        athleteId:
          meeting.teamAthleteId,

        startMinute,

        endMinute,
      });

    }

    meetingsByDate.set(
      day.date,
      intervals
    );

  }

  return meetingsByDate;
}


// =========================================================
// TIME RANGE
// =========================================================

function getAcademicCommitmentTimeRange(
  meetingsByDate:
    Map<string, AcademicMeetingInterval[]>,

  intervalMinutes: number
): {
  startMinute: number;
  endMinute: number;
} {

  let earliest =
    DEFAULT_ACADEMIC_START_MINUTE;

  let latest =
    DEFAULT_ACADEMIC_END_MINUTE;

  for (
    const intervals
    of meetingsByDate.values()
  ) {

    for (const interval of intervals) {

      earliest = Math.min(
        earliest,
        interval.startMinute
      );

      latest = Math.max(
        latest,
        interval.endMinute
      );

    }

  }

  return {
    startMinute:
      Math.max(
        0,
        Math.floor(
          earliest / intervalMinutes
        ) * intervalMinutes
      ),

    endMinute:
      Math.min(
        1440,
        Math.ceil(
          latest / intervalMinutes
        ) * intervalMinutes
      ),
  };
}


// =========================================================
// BUILD COMMITMENT GRID
// =========================================================

export function buildAcademicCommitmentGrid(
  athletes: AcademicCommitmentAthlete[],

  meetings: ClassCalendarMeeting[],

  week: CalendarWeek,

  intervalMinutes =
    ACADEMIC_INTERVAL_MINUTES
): AcademicCommitmentGrid {

  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes <= 0 ||
    60 % intervalMinutes !== 0
  ) {

    throw new Error(
      "Invalid academic commitment interval."
    );

  }


  // =======================================================
  // UNIQUE ATHLETES
  // =======================================================

  const uniqueAthletes = [
    ...new Map(
      athletes.map(
        (athlete) => [
          athlete.id,
          athlete,
        ] as const
      )
    ).values(),
  ];

  const athleteIds =
    new Set(
      uniqueAthletes.map(
        (athlete) => athlete.id
      )
    );

  const totalAthletes =
    uniqueAthletes.length;

  const athletesWithClasses =
    uniqueAthletes.filter(
      (athlete) =>
        athlete.hasClasses
    ).length;

  const athletesWithoutClasses =
    totalAthletes -
    athletesWithClasses;


  // =======================================================
  // MEETING INTERVALS
  // =======================================================

  const meetingsByDate =
    getAcademicMeetingsByDate(
      meetings,
      week,
      athleteIds
    );

  const {
    startMinute,
    endMinute,
  } =
    getAcademicCommitmentTimeRange(
      meetingsByDate,
      intervalMinutes
    );


  // =======================================================
  // SUMMARY COUNTERS
  // =======================================================

  let totalIntervals = 0;

  let intervalsWithoutConflicts = 0;

  let maximumCommittedAthletes = 0;

  const rows:
    AcademicCommitmentRow[] = [];


  // =======================================================
  // BUILD INTERVAL ROWS
  // =======================================================

  for (
    let intervalStart = startMinute;

    intervalStart < endMinute;

    intervalStart += intervalMinutes
  ) {

    const intervalEnd =
      Math.min(
        intervalStart + intervalMinutes,
        endMinute
      );

    const cells:
      AcademicCommitmentCell[] = [];


    // =====================================================
    // BUILD DAY CELLS
    // =====================================================

    for (const day of week.days) {

      const committedIds =
        new Set<string>();

      if (day.isWithinTerm) {

        const dailyMeetings =
          meetingsByDate.get(day.date) ?? [];

        for (
          const meeting
          of dailyMeetings
        ) {

          if (
            doAcademicIntervalsOverlap(
              intervalStart,
              intervalEnd,

              meeting.startMinute,
              meeting.endMinute
            )
          ) {

            committedIds.add(
              meeting.athleteId
            );

          }

        }

      }

      const committedAthleteIds =
        [...committedIds];

      const unblockedAthleteIds =
        day.isWithinTerm

          ? uniqueAthletes
              .filter(
                (athlete) =>
                  !committedIds.has(
                    athlete.id
                  )
              )
              .map(
                (athlete) => athlete.id
              )

          : [];

      const committedCount =
        committedAthleteIds.length;

      const unblockedCount =
        unblockedAthleteIds.length;

      const commitmentPercentage =
        totalAthletes > 0
          ? (
              committedCount /
              totalAthletes
            ) * 100
          : 0;

      cells.push({
        id:
          `${day.date}:${intervalStart}`,

        date:
          day.date,

        startMinute:
          intervalStart,

        endMinute:
          intervalEnd,

        isWithinTerm:
          day.isWithinTerm,

        totalAthletes,

        committedAthleteIds,

        unblockedAthleteIds,

        committedCount,

        unblockedCount,

        commitmentPercentage,

        level:
          getAcademicCommitmentLevel(
            commitmentPercentage
          ),
      });


      // ===================================================
      // UPDATE SUMMARY
      // ===================================================

      if (
        day.isWithinTerm &&
        totalAthletes > 0
      ) {

        totalIntervals++;

        if (committedCount === 0) {
          intervalsWithoutConflicts++;
        }

        maximumCommittedAthletes =
          Math.max(
            maximumCommittedAthletes,
            committedCount
          );

      }

    }

    rows.push({
      startMinute:
        intervalStart,

      endMinute:
        intervalEnd,

      cells,
    });

  }


  // =======================================================
  // RETURN GRID
  // =======================================================

  return {
    rows,

    startMinute,
    endMinute,

    intervalMinutes,

    summary: {
      totalAthletes,

      athletesWithClasses,

      athletesWithoutClasses,

      coveragePercentage:
        totalAthletes > 0
          ? (
              athletesWithClasses /
              totalAthletes
            ) * 100
          : 0,

      totalIntervals,

      intervalsWithoutConflicts,

      maximumCommittedAthletes,
    },
  };
}