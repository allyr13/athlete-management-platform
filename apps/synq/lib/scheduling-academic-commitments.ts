import "server-only";

import {
  getTeamClasses,
} from "@repo/supabase/queries/class-schedules";

import type {
  AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  getClassCalendarMeetings,
  type AthleteClass,
  type ClassCalendarMeeting,
} from "@repo/supabase/types/class-schedules";

import {
  isValidSchedulingDate,
} from "./scheduling-conflicts";


// =========================================================
// TYPES
// =========================================================

export type SchedulingAcademicDateRange = {
  startDate: string;

  endDate: string;
};


export type SchedulingAcademicCommitmentInput = {
  teamId: string;

  organizationId: string;

  academicTerms: readonly AcademicTerm[];

  dateRange: SchedulingAcademicDateRange;

  teamAthleteIds?: readonly string[];
};


export type SchedulingAcademicCommitmentResult = {
  teamId: string;

  organizationId: string;

  dateRange: SchedulingAcademicDateRange;

  academicTerms: AcademicTerm[];

  classes: AthleteClass[];

  meetings: ClassCalendarMeeting[];

  totalAcademicTerms: number;

  totalClasses: number;

  totalMeetings: number;

  athletesWithClasses: number;

  hasAcademicTerms: boolean;

  hasClasses: boolean;

  hasMeetings: boolean;
};


// =========================================================
// VALIDATE DATE RANGE
// =========================================================

export function assertSchedulingAcademicDateRange(
  dateRange: SchedulingAcademicDateRange
): void {
  if (
    !isValidSchedulingDate(
      dateRange.startDate
    ) ||

    !isValidSchedulingDate(
      dateRange.endDate
    ) ||

    dateRange.startDate >
      dateRange.endDate
  ) {
    throw new Error(
      "Invalid academic scheduling date range."
    );
  }
}


// =========================================================
// CHECK DATE RANGE OVERLAP
// =========================================================

export function doSchedulingAcademicDateRangesOverlap(
  first: SchedulingAcademicDateRange,
  second: SchedulingAcademicDateRange
): boolean {
  assertSchedulingAcademicDateRange(
    first
  );

  assertSchedulingAcademicDateRange(
    second
  );

  return (
    first.startDate <= second.endDate &&

    second.startDate <= first.endDate
  );
}


// =========================================================
// GET RELEVANT ACADEMIC TERMS
// =========================================================

export function getRelevantSchedulingAcademicTerms(
  academicTerms: readonly AcademicTerm[],
  organizationId: string,
  dateRange: SchedulingAcademicDateRange
): AcademicTerm[] {
  assertSchedulingAcademicDateRange(
    dateRange
  );

  const termsById =
    new Map<string, AcademicTerm>();

  for (const term of academicTerms) {
    if (
      term.organizationId !==
      organizationId
    ) {
      continue;
    }

    const overlaps =
      doSchedulingAcademicDateRangesOverlap(
        {
          startDate: term.startDate,

          endDate: term.endDate,
        },

        dateRange
      );

    if (!overlaps) {
      continue;
    }

    if (!termsById.has(term.id)) {
      termsById.set(
        term.id,
        term
      );
    }
  }

  return [...termsById.values()].sort(
    (a, b) =>
      a.startDate.localeCompare(
        b.startDate
      ) ||

      a.endDate.localeCompare(
        b.endDate
      ) ||

      a.name.localeCompare(b.name) ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// GET DATE RANGE INTERSECTION
// =========================================================

export function getSchedulingAcademicDateRangeIntersection(
  first: SchedulingAcademicDateRange,
  second: SchedulingAcademicDateRange
): SchedulingAcademicDateRange | null {
  if (
    !doSchedulingAcademicDateRangesOverlap(
      first,
      second
    )
  ) {
    return null;
  }

  return {
    startDate:
      first.startDate > second.startDate
        ? first.startDate
        : second.startDate,

    endDate:
      first.endDate < second.endDate
        ? first.endDate
        : second.endDate,
  };
}


// =========================================================
// FILTER CLASSES BY TEAM AND ATHLETE
// =========================================================

function filterSchedulingAcademicClasses(
  classes: readonly AthleteClass[],
  teamId: string,
  organizationId: string,
  academicTermId: string,
  teamAthleteIds?: ReadonlySet<string>
): AthleteClass[] {
  const classesById =
    new Map<string, AthleteClass>();

  for (const athleteClass of classes) {
    if (
      athleteClass.teamId !== teamId ||

      athleteClass.organizationId !==
        organizationId ||

      athleteClass.academicTermId !==
        academicTermId
    ) {
      continue;
    }

    if (
      teamAthleteIds !== undefined &&

      !teamAthleteIds.has(
        athleteClass.teamAthleteId
      )
    ) {
      continue;
    }

    if (
      !classesById.has(
        athleteClass.id
      )
    ) {
      classesById.set(
        athleteClass.id,

        athleteClass
      );
    }
  }

  return [...classesById.values()];
}


// =========================================================
// CLIP MEETING TO ACADEMIC TERM
// =========================================================

export function clipSchedulingAcademicMeeting(
  meeting: ClassCalendarMeeting,
  academicTerm: AcademicTerm,
  dateRange: SchedulingAcademicDateRange
): ClassCalendarMeeting | null {
  if (
    meeting.academicTermId !==
    academicTerm.id
  ) {
    return null;
  }

  const termIntersection =
    getSchedulingAcademicDateRangeIntersection(
      {
        startDate:
          meeting.effectiveStartDate,

        endDate:
          meeting.effectiveEndDate,
      },

      {
        startDate:
          academicTerm.startDate,

        endDate:
          academicTerm.endDate,
      }
    );

  if (!termIntersection) {
    return null;
  }

  const requestedIntersection =
    getSchedulingAcademicDateRangeIntersection(
      termIntersection,

      dateRange
    );

  if (!requestedIntersection) {
    return null;
  }

  return {
    ...meeting,

    effectiveStartDate:
      requestedIntersection.startDate,

    effectiveEndDate:
      requestedIntersection.endDate,
  };
}


// =========================================================
// DEDUPLICATE CLASS MEETINGS
// =========================================================

function getUniqueSchedulingAcademicMeetings(
  meetings: readonly ClassCalendarMeeting[]
): ClassCalendarMeeting[] {
  const meetingsByKey =
    new Map<
      string,
      ClassCalendarMeeting
    >();

  for (const meeting of meetings) {
    const key = JSON.stringify([
      meeting.academicTermId,

      meeting.teamAthleteId,

      meeting.id,
    ]);

    if (!meetingsByKey.has(key)) {
      meetingsByKey.set(
        key,
        meeting
      );
    }
  }

  return [...meetingsByKey.values()].sort(
    (a, b) =>
      a.teamAthleteId.localeCompare(
        b.teamAthleteId
      ) ||

      a.dayOfWeek - b.dayOfWeek ||

      a.startTime.localeCompare(
        b.startTime
      ) ||

      a.endTime.localeCompare(
        b.endTime
      ) ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// RETRIEVE ACADEMIC COMMITMENTS
// =========================================================

export async function getSchedulingAcademicCommitments(
  input: SchedulingAcademicCommitmentInput
): Promise<SchedulingAcademicCommitmentResult> {
  const {
    teamId,

    organizationId,

    dateRange,
  } = input;

  assertSchedulingAcademicDateRange(
    dateRange
  );

  const academicTerms =
    getRelevantSchedulingAcademicTerms(
      input.academicTerms,

      organizationId,

      dateRange
    );

  const teamAthleteIds =
    input.teamAthleteIds === undefined
      ? undefined
      : new Set(
          input.teamAthleteIds
        );

  // Retrieve classes independently for
  // every relevant academic term.

  const termResults =
    await Promise.all(
      academicTerms.map(
        async (academicTerm) => {
          const termClasses =
            await getTeamClasses(
              teamId,

              organizationId,

              academicTerm.id
            );

          const classes =
            filterSchedulingAcademicClasses(
              termClasses,

              teamId,

              organizationId,

              academicTerm.id,

              teamAthleteIds
            );

          const calendarMeetings =
            getClassCalendarMeetings(
              classes
            );

          const meetings:
            ClassCalendarMeeting[] = [];

          for (
            const meeting of
            calendarMeetings
          ) {
            const clippedMeeting =
              clipSchedulingAcademicMeeting(
                meeting,

                academicTerm,

                dateRange
              );

            if (clippedMeeting) {
              meetings.push(
                clippedMeeting
              );
            }
          }

          return {
            classes,

            meetings,
          };
        }
      )
    );

  const classesById =
    new Map<string, AthleteClass>();

  for (const result of termResults) {
    for (
      const athleteClass of
      result.classes
    ) {
      classesById.set(
        athleteClass.id,

        athleteClass
      );
    }
  }

  const classes = [
    ...classesById.values(),
  ];

  const meetings =
    getUniqueSchedulingAcademicMeetings(
      termResults.flatMap(
        (result) => result.meetings
      )
    );

  const athletesWithClasses =
    new Set(
      classes.map(
        (athleteClass) =>
          athleteClass.teamAthleteId
      )
    ).size;

  return {
    teamId,

    organizationId,

    dateRange,

    academicTerms,

    classes,

    meetings,

    totalAcademicTerms:
      academicTerms.length,

    totalClasses:
      classes.length,

    totalMeetings:
      meetings.length,

    athletesWithClasses,

    hasAcademicTerms:
      academicTerms.length > 0,

    hasClasses:
      classes.length > 0,

    hasMeetings:
      meetings.length > 0,
  };
}