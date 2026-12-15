import {
  CLASS_WEEKDAYS,
  classTimeToSeconds,
  getISOWeekday,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteClass,
  ClassMeetingInput,
  ClassMeetingType,
  ClassDeliveryMode,
  ClassWeekday,
} from "@repo/supabase/types/class-schedules";

import {
  athleteClassFormSchema,
  validateClassTermBoundaries,
  hasWeekdayOccurrence,
  isValidClassDate,
  isValidClassTime,
  MAX_CLASS_MEETINGS,
} from "./class-schedule-validation";

import type {
  AthleteClassFormValues,
} from "./class-schedule-validation";


// =========================================================
// MEETING GROUP TYPES
// =========================================================

export type ClassMeetingGroup = {
  id: string;

  meetingType: ClassMeetingType;

  daysOfWeek: ClassWeekday[];

  startTime: string;
  endTime: string;

  location: string;

  effectiveStartDate: string;
  effectiveEndDate: string;
};


// =========================================================
// GROUPED CLASS FORM
// =========================================================

export type GroupedAthleteClassFormValues = {
  courseName: string;
  courseCode: string;

  deliveryMode: ClassDeliveryMode;

  notes: string;

  meetingGroups: ClassMeetingGroup[];
};


// =========================================================
// MEETING GROUP VALIDATION RESULT
// =========================================================

export type GroupedClassValidationResult =
  | {
      success: true;
      data: AthleteClassFormValues;
    }
  | {
      success: false;
      error: string;
    };


// =========================================================
// MEETING GROUP SUMMARY
// =========================================================

export type ClassMeetingGroupSummary = {
  totalGroups: number;

  totalMeetings: number;

  totalRecurringMinutes: number;

  scheduledDays: ClassWeekday[];
};


// =========================================================
// GROUP IDENTIFIER
// =========================================================

function createMeetingGroupId(): string {
  return globalThis.crypto.randomUUID();
}


// =========================================================
// SORT AND NORMALIZE WEEKDAYS
// =========================================================

export function normalizeMeetingGroupDays(
  days: ClassWeekday[]
): ClassWeekday[] {
  return Array.from(
    new Set(days)
  ).sort((a, b) => a - b);
}


// =========================================================
// TOGGLE WEEKDAY
// =========================================================

export function toggleMeetingGroupDay(
  days: ClassWeekday[],
  day: ClassWeekday
): ClassWeekday[] {
  if (days.includes(day)) {
    return normalizeMeetingGroupDays(
      days.filter(
        (existingDay) =>
          existingDay !== day
      )
    );
  }

  return normalizeMeetingGroupDays([
    ...days,
    day,
  ]);
}


// =========================================================
// AVAILABLE WEEKDAYS
// =========================================================

export function getAvailableMeetingDays(
  startDate: string,
  endDate: string
): ClassWeekday[] {
  if (
    !isValidClassDate(startDate) ||
    !isValidClassDate(endDate) ||
    endDate < startDate
  ) {
    return [];
  }

  return CLASS_WEEKDAYS
    .map((day) => day.value)
    .filter((day) =>
      hasWeekdayOccurrence(
        day,
        startDate,
        endDate
      )
    );
}


// =========================================================
// DEFAULT MEETING GROUP
// =========================================================

export function createDefaultMeetingGroup(
  termStartDate: string,
  termEndDate: string,
  meetingType: ClassMeetingType = "lecture"
): ClassMeetingGroup {
  const availableDays =
    getAvailableMeetingDays(
      termStartDate,
      termEndDate
    );

  const defaultDay: ClassWeekday =
    availableDays.includes(1)
      ? 1
      : availableDays[0] ??
        (
          isValidClassDate(termStartDate)
            ? getISOWeekday(termStartDate)
            : 1
        );

  return {
    id: createMeetingGroupId(),

    meetingType,

    daysOfWeek: [defaultDay],

    startTime: "09:00",
    endTime: "09:50",

    location: "",

    effectiveStartDate:
      termStartDate,

    effectiveEndDate:
      termEndDate,
  };
}


// =========================================================
// EMPTY GROUPED CLASS FORM
// =========================================================

export function createEmptyGroupedClassForm(
  termStartDate: string,
  termEndDate: string
): GroupedAthleteClassFormValues {
  return {
    courseName: "",
    courseCode: "",

    deliveryMode: "in_person",

    notes: "",

    meetingGroups: [
      createDefaultMeetingGroup(
        termStartDate,
        termEndDate
      ),
    ],
  };
}


// =========================================================
// NORMALIZE TIME FOR COMPARISON
// =========================================================

function normalizeTimeForGrouping(
  value: string
): number | string {
  return isValidClassTime(value)
    ? classTimeToSeconds(value)
    : value;
}


// =========================================================
// MEETING GROUP KEY
// =========================================================

function getMeetingGroupKey(
  meeting: ClassMeetingInput
): string {
  return JSON.stringify([
    meeting.meetingType,

    normalizeTimeForGrouping(
      meeting.startTime
    ),

    normalizeTimeForGrouping(
      meeting.endTime
    ),

    meeting.location.trim(),

    meeting.effectiveStartDate,

    meeting.effectiveEndDate,
  ]);
}


// =========================================================
// CONVERT MEETINGS INTO GROUPS
// =========================================================

export function groupClassMeetings(
  meetings: ClassMeetingInput[]
): ClassMeetingGroup[] {
  const groups = new Map<
    string,
    ClassMeetingGroup
  >();

  for (const meeting of meetings) {
    const key =
      getMeetingGroupKey(meeting);

    const existingGroup =
      groups.get(key);

    if (existingGroup) {
      existingGroup.daysOfWeek =
        normalizeMeetingGroupDays([
          ...existingGroup.daysOfWeek,
          meeting.dayOfWeek,
        ]);

      continue;
    }

    groups.set(key, {
      id: createMeetingGroupId(),

      meetingType:
        meeting.meetingType,

      daysOfWeek: [
        meeting.dayOfWeek,
      ],

      startTime:
        meeting.startTime,

      endTime:
        meeting.endTime,

      location:
        meeting.location,

      effectiveStartDate:
        meeting.effectiveStartDate,

      effectiveEndDate:
        meeting.effectiveEndDate,
    });
  }

  return Array.from(
    groups.values()
  ).sort((a, b) => {
    const dayA =
      a.daysOfWeek[0] ?? 8;

    const dayB =
      b.daysOfWeek[0] ?? 8;

    if (dayA !== dayB) {
      return dayA - dayB;
    }

    if (
      isValidClassTime(a.startTime) &&
      isValidClassTime(b.startTime)
    ) {
      const timeDifference =
        classTimeToSeconds(a.startTime) -
        classTimeToSeconds(b.startTime);

      if (timeDifference !== 0) {
        return timeDifference;
      }
    }

    return (
      a.effectiveStartDate.localeCompare(
        b.effectiveStartDate
      ) ||

      a.meetingType.localeCompare(
        b.meetingType
      )
    );
  });
}


// =========================================================
// EXPAND GROUP INTO INDIVIDUAL MEETINGS
// =========================================================

export function expandClassMeetingGroup(
  group: ClassMeetingGroup
): ClassMeetingInput[] {
  return normalizeMeetingGroupDays(
    group.daysOfWeek
  ).map((dayOfWeek) => ({
    meetingType:
      group.meetingType,

    dayOfWeek,

    startTime:
      group.startTime,

    endTime:
      group.endTime,

    location:
      group.location,

    effectiveStartDate:
      group.effectiveStartDate,

    effectiveEndDate:
      group.effectiveEndDate,
  }));
}


// =========================================================
// EXPAND ALL MEETING GROUPS
// =========================================================

export function expandClassMeetingGroups(
  groups: ClassMeetingGroup[]
): ClassMeetingInput[] {
  return groups.flatMap(
    expandClassMeetingGroup
  );
}


// =========================================================
// EXISTING CLASS TO GROUPED FORM
// =========================================================

export function getGroupedAthleteClassFormValues(
  athleteClass: AthleteClass
): GroupedAthleteClassFormValues {
  const meetings: ClassMeetingInput[] =
    athleteClass.meetings.map(
      (meeting) => ({
        meetingType:
          meeting.meetingType,

        dayOfWeek:
          meeting.dayOfWeek,

        startTime:
          meeting.startTime,

        endTime:
          meeting.endTime,

        location:
          meeting.location ?? "",

        effectiveStartDate:
          meeting.effectiveStartDate,

        effectiveEndDate:
          meeting.effectiveEndDate,
      })
    );

  return {
    courseName:
      athleteClass.courseName,

    courseCode:
      athleteClass.courseCode ?? "",

    deliveryMode:
      athleteClass.deliveryMode,

    notes:
      athleteClass.notes ?? "",

    meetingGroups:
      groupClassMeetings(meetings),
  };
}


// =========================================================
// CONVERT GROUPED FORM TO SERVER INPUT
// =========================================================

export function toAthleteClassFormValues(
  values: GroupedAthleteClassFormValues
): AthleteClassFormValues {
  return {
    courseName:
      values.courseName,

    courseCode:
      values.courseCode,

    deliveryMode:
      values.deliveryMode,

    notes:
      values.notes,

    meetings:
      expandClassMeetingGroups(
        values.meetingGroups
      ),
  };
}


// =========================================================
// VALIDATE GROUPED CLASS FORM
// =========================================================

export function validateGroupedAthleteClassForm(
  values: GroupedAthleteClassFormValues,
  termStartDate: string,
  termEndDate: string
): GroupedClassValidationResult {
  if (
    !isValidClassDate(termStartDate) ||
    !isValidClassDate(termEndDate) ||
    termEndDate < termStartDate
  ) {
    return {
      success: false,

      error:
        "The academic term dates are invalid.",
    };
  }

  const isAsynchronous =
    values.deliveryMode ===
    "online_asynchronous";

  if (
    isAsynchronous &&
    values.meetingGroups.length > 0
  ) {
    return {
      success: false,

      error:
        "Asynchronous courses cannot have fixed meeting groups.",
    };
  }

  if (
    !isAsynchronous &&
    values.meetingGroups.length === 0
  ) {
    return {
      success: false,

      error:
        "Add at least one meeting group.",
    };
  }

  let totalMeetings = 0;

  for (const [index, group] of values.meetingGroups.entries()) {

    const groupLabel =
      `Meeting group ${index + 1}`;

    if (
      group.daysOfWeek.length === 0
    ) {
      return {
        success: false,

        error:
          `${groupLabel}: select at least one weekday.`,
      };
    }

    if (
      !isValidClassTime(group.startTime) ||
      !isValidClassTime(group.endTime)
    ) {
      return {
        success: false,

        error:
          `${groupLabel}: enter valid meeting times.`,
      };
    }

    if (
      classTimeToSeconds(group.endTime) <=
      classTimeToSeconds(group.startTime)
    ) {
      return {
        success: false,

        error:
          `${groupLabel}: end time must be after start time.`,
      };
    }

    if (
      !isValidClassDate(
        group.effectiveStartDate
      ) ||

      !isValidClassDate(
        group.effectiveEndDate
      ) ||

      group.effectiveEndDate <
        group.effectiveStartDate
    ) {
      return {
        success: false,

        error:
          `${groupLabel}: enter valid effective dates.`,
      };
    }

    if (
      group.effectiveStartDate <
        termStartDate ||

      group.effectiveEndDate >
        termEndDate
    ) {
      return {
        success: false,

        error:
          `${groupLabel}: dates must fall within the academic term.`,
      };
    }

    for (const day of group.daysOfWeek) {
      if (
        !hasWeekdayOccurrence(
          day,
          group.effectiveStartDate,
          group.effectiveEndDate
        )
      ) {
        return {
          success: false,

          error:
            `${groupLabel}: a selected weekday does not occur within the effective dates.`,
        };
      }
    }

    totalMeetings +=
      normalizeMeetingGroupDays(
        group.daysOfWeek
      ).length;

    if (
      totalMeetings >
      MAX_CLASS_MEETINGS
    ) {
      return {
        success: false,

        error:
          `A course cannot have more than ${MAX_CLASS_MEETINGS} meetings.`,
      };
    }
  }

  const expandedValues =
    toAthleteClassFormValues(values);

  const parsed =
    athleteClassFormSchema.safeParse(
      expandedValues
    );

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid class information.",
    };
  }

  const boundaryError =
    validateClassTermBoundaries(
      parsed.data.meetings,
      termStartDate,
      termEndDate
    );

  if (boundaryError) {
    return {
      success: false,

      error: boundaryError,
    };
  }

  return {
    success: true,

    data: parsed.data,
  };
}


// =========================================================
// MEETING GROUP SUMMARY
// =========================================================

export function getClassMeetingGroupSummary(
  groups: ClassMeetingGroup[]
): ClassMeetingGroupSummary {
  let totalMeetings = 0;

  let totalRecurringMinutes = 0;

  const scheduledDays =
    new Set<ClassWeekday>();

  for (const group of groups) {
    const days =
      normalizeMeetingGroupDays(
        group.daysOfWeek
      );

    totalMeetings += days.length;

    for (const day of days) {
      scheduledDays.add(day);
    }

    if (
      !isValidClassTime(group.startTime) ||
      !isValidClassTime(group.endTime)
    ) {
      continue;
    }

    const durationMinutes =
      Math.max(
        0,

        (
          classTimeToSeconds(
            group.endTime
          ) -

          classTimeToSeconds(
            group.startTime
          )
        ) / 60
      );

    totalRecurringMinutes +=
      durationMinutes * days.length;
  }

  return {
    totalGroups:
      groups.length,

    totalMeetings,

    totalRecurringMinutes,

    scheduledDays:
      normalizeMeetingGroupDays(
        Array.from(scheduledDays)
      ),
  };
}


// =========================================================
// DUPLICATE MEETING GROUP
// =========================================================

export function duplicateClassMeetingGroup(
  group: ClassMeetingGroup
): ClassMeetingGroup {
  return {
    ...group,

    id: createMeetingGroupId(),

    daysOfWeek: [
      ...group.daysOfWeek,
    ],
  };
}


// =========================================================
// UPDATE MEETING GROUP
// =========================================================

export function updateClassMeetingGroup(
  groups: ClassMeetingGroup[],
  updatedGroup: ClassMeetingGroup
): ClassMeetingGroup[] {
  return groups.map((group) =>
    group.id === updatedGroup.id
      ? {
          ...updatedGroup,

          daysOfWeek:
            normalizeMeetingGroupDays(
              updatedGroup.daysOfWeek
            ),
        }
      : group
  );
}


// =========================================================
// REMOVE MEETING GROUP
// =========================================================

export function removeClassMeetingGroup(
  groups: ClassMeetingGroup[],
  groupId: string
): ClassMeetingGroup[] {
  return groups.filter(
    (group) =>
      group.id !== groupId
  );
}