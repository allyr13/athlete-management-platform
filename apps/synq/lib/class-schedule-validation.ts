import { z } from "zod";

import {
  CLASS_DELIVERY_MODES,
  CLASS_MEETING_TYPES,
  classTimeToSeconds,
  getISOWeekday,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteClass,
  ClassMeetingInput,
  ClassWeekday,
} from "@repo/supabase/types/class-schedules";


// =========================================================
// VALIDATION CONSTANTS
// =========================================================

const DELIVERY_MODE_VALUES = CLASS_DELIVERY_MODES.map(
  (mode) => mode.value
) as [
  (typeof CLASS_DELIVERY_MODES)[number]["value"],
  ...(typeof CLASS_DELIVERY_MODES)[number]["value"][],
];

const MEETING_TYPE_VALUES = CLASS_MEETING_TYPES.map(
  (type) => type.value
) as [
  (typeof CLASS_MEETING_TYPES)[number]["value"],
  ...(typeof CLASS_MEETING_TYPES)[number]["value"][],
];

export const MAX_CLASS_MEETINGS = 100;


// =========================================================
// CALENDAR DATE VALIDATION
// =========================================================

export function isValidClassDate(
  value: string
): boolean {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000-")
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00Z`
  );

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}


// =========================================================
// TIME VALIDATION
// =========================================================

export function isValidClassTime(
  value: string
): boolean {
  try {
    classTimeToSeconds(value);

    return true;
  } catch {
    return false;
  }
}


// =========================================================
// DATE RANGE OCCURRENCE VALIDATION
// =========================================================

export function hasWeekdayOccurrence(
  dayOfWeek: ClassWeekday,
  startDate: string,
  endDate: string
): boolean {
  if (
    !isValidClassDate(startDate) ||
    !isValidClassDate(endDate) ||
    endDate < startDate
  ) {
    return false;
  }

  const startWeekday =
    getISOWeekday(startDate);

  const daysUntilOccurrence =
    (
      dayOfWeek -
      startWeekday +
      7
    ) % 7;

  const firstOccurrence = new Date(
    `${startDate}T00:00:00Z`
  );

  firstOccurrence.setUTCDate(
    firstOccurrence.getUTCDate() +
      daysUntilOccurrence
  );

  const lastDate = new Date(
    `${endDate}T00:00:00Z`
  );

  return (
    firstOccurrence.getTime() <=
    lastDate.getTime()
  );
}


// =========================================================
// WEEKDAY SCHEMA
// =========================================================

const weekdaySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);


// =========================================================
// CLASS MEETING SCHEMA
// =========================================================

export const classMeetingSchema = z
  .object({
    meetingType: z.enum(
      MEETING_TYPE_VALUES
    ),

    dayOfWeek: weekdaySchema,

    startTime: z
      .string()
      .refine(
        isValidClassTime,
        "Enter a valid start time."
      ),

    endTime: z
      .string()
      .refine(
        isValidClassTime,
        "Enter a valid end time."
      ),

    location: z
      .string()
      .trim()
      .max(
        150,
        "Location cannot exceed 150 characters."
      ),

    effectiveStartDate: z
      .string()
      .refine(
        isValidClassDate,
        "Enter a valid effective start date."
      ),

    effectiveEndDate: z
      .string()
      .refine(
        isValidClassDate,
        "Enter a valid effective end date."
      ),
  })
  .superRefine((meeting, ctx) => {
    const validTimes =
      isValidClassTime(meeting.startTime) &&
      isValidClassTime(meeting.endTime);

    if (
      validTimes &&
      classTimeToSeconds(meeting.endTime) <=
        classTimeToSeconds(meeting.startTime)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message:
          "End time must be after start time.",
      });
    }

    const validDates =
      isValidClassDate(
        meeting.effectiveStartDate
      ) &&
      isValidClassDate(
        meeting.effectiveEndDate
      );

    if (!validDates) {
      return;
    }

    if (
      meeting.effectiveEndDate <
      meeting.effectiveStartDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["effectiveEndDate"],
        message:
          "End date must be on or after start date.",
      });

      return;
    }

    if (
      !hasWeekdayOccurrence(
        meeting.dayOfWeek,
        meeting.effectiveStartDate,
        meeting.effectiveEndDate
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dayOfWeek"],
        message:
          "The selected weekday does not occur within the effective dates.",
      });
    }
  });


// =========================================================
// DUPLICATE MEETING DETECTION
// =========================================================

export function getClassMeetingKey(
  meeting: ClassMeetingInput
): string {
  return [
    meeting.dayOfWeek,

    classTimeToSeconds(
      meeting.startTime
    ),

    classTimeToSeconds(
      meeting.endTime
    ),

    meeting.effectiveStartDate,

    meeting.effectiveEndDate,
  ].join("|");
}


// =========================================================
// BASE CLASS SCHEMA
// =========================================================

const athleteClassBaseSchema = z.object({
  courseName: z
    .string()
    .trim()
    .min(
      1,
      "Course name is required."
    )
    .max(
      150,
      "Course name cannot exceed 150 characters."
    ),

  courseCode: z
    .string()
    .trim()
    .max(
      50,
      "Course code cannot exceed 50 characters."
    ),

  deliveryMode: z.enum(
    DELIVERY_MODE_VALUES
  ),

  notes: z
    .string()
    .trim()
    .max(
      2000,
      "Notes cannot exceed 2,000 characters."
    ),

  meetings: z
    .array(classMeetingSchema)
    .max(
      MAX_CLASS_MEETINGS,
      `A course cannot have more than ${MAX_CLASS_MEETINGS} meetings.`
    ),
});


// =========================================================
// SHARED COURSE VALIDATION
// =========================================================

type AthleteClassBaseValues =
  z.infer<typeof athleteClassBaseSchema>;

function validateAthleteClass(
  values: AthleteClassBaseValues,
  ctx: z.RefinementCtx
): void {
  const isAsynchronous =
    values.deliveryMode ===
    "online_asynchronous";

  if (
    isAsynchronous &&
    values.meetings.length > 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["meetings"],
      message:
        "Asynchronous courses cannot have fixed meetings.",
    });
  }

  if (
    !isAsynchronous &&
    values.meetings.length === 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["meetings"],
      message:
        "At least one class meeting is required.",
    });
  }

  const meetingKeys = new Set<string>();

  values.meetings.forEach(
    (meeting, index) => {
      if (
        !isValidClassTime(
          meeting.startTime
        ) ||
        !isValidClassTime(
          meeting.endTime
        )
      ) {
        return;
      }

      const key =
        getClassMeetingKey(meeting);

      if (meetingKeys.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["meetings", index],
          message:
            "Duplicate class meetings are not allowed.",
        });
      }

      meetingKeys.add(key);
    }
  );
}


// =========================================================
// CLASS FORM SCHEMA
// =========================================================

export const athleteClassFormSchema =
  athleteClassBaseSchema.superRefine(
    validateAthleteClass
  );

export type AthleteClassFormValues =
  z.infer<typeof athleteClassFormSchema>;


// =========================================================
// CREATE CLASS SCHEMA
// =========================================================

export const createAthleteClassSchema =
  athleteClassBaseSchema
    .extend({
      teamAthleteId: z
        .string()
        .uuid(
          "Invalid athlete identifier."
        ),

      academicTermId: z
        .string()
        .uuid(
          "Invalid academic term identifier."
        ),
    })
    .superRefine(validateAthleteClass);


// =========================================================
// UPDATE CLASS SCHEMA
// =========================================================

export const updateAthleteClassSchema =
  athleteClassBaseSchema
    .extend({
      classId: z
        .string()
        .uuid(
          "Invalid class identifier."
        ),

      academicTermId: z
        .string()
        .uuid(
          "Invalid academic term identifier."
        ),
    })
    .superRefine(validateAthleteClass);


// =========================================================
// DELETE CLASS SCHEMA
// =========================================================

export const deleteAthleteClassSchema =
  z.object({
    classId: z
      .string()
      .uuid(
        "Invalid class identifier."
      ),

    academicTermId: z
      .string()
      .uuid(
        "Invalid academic term identifier."
      ),
  });


// =========================================================
// ACADEMIC TERM BOUNDARY VALIDATION
// =========================================================

export function validateClassTermBoundaries(
  meetings: ClassMeetingInput[],
  termStartDate: string,
  termEndDate: string
): string | null {
  for (const meeting of meetings) {
    if (
      !isValidClassDate(
        meeting.effectiveStartDate
      ) ||
      !isValidClassDate(
        meeting.effectiveEndDate
      )
    ) {
      return "Invalid class meeting dates.";
    }

    if (
      meeting.effectiveStartDate <
        termStartDate ||
      meeting.effectiveEndDate >
        termEndDate
    ) {
      return (
        "Class meeting dates must fall " +
        "within the academic term."
      );
    }
  }

  return null;
}


// =========================================================
// EMPTY CLASS FORM
// =========================================================

export function createEmptyAthleteClassForm():
  AthleteClassFormValues {
  return {
    courseName: "",
    courseCode: "",
    deliveryMode: "in_person",
    notes: "",
    meetings: [],
  };
}


// =========================================================
// DEFAULT MEETING FORM
// =========================================================

export function createDefaultClassMeeting(
  termStartDate: string,
  termEndDate: string,
  dayOfWeek: ClassWeekday = 1
): ClassMeetingInput {
  return {
    meetingType: "lecture",

    dayOfWeek,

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
// EXISTING CLASS TO FORM VALUES
// =========================================================

export function getAthleteClassFormValues(
  athleteClass: AthleteClass
): AthleteClassFormValues {
  return {
    courseName:
      athleteClass.courseName,

    courseCode:
      athleteClass.courseCode ?? "",

    deliveryMode:
      athleteClass.deliveryMode,

    notes:
      athleteClass.notes ?? "",

    meetings: athleteClass.meetings.map(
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
    ),
  };
}


// =========================================================
// NORMALIZED MEETING COMPARISON
// =========================================================

function normalizeMeetingForComparison(
  meeting: ClassMeetingInput
): string {
  return JSON.stringify([
    meeting.meetingType,

    meeting.dayOfWeek,

    isValidClassTime(meeting.startTime)
      ? classTimeToSeconds(
          meeting.startTime
        )
      : meeting.startTime,

    isValidClassTime(meeting.endTime)
      ? classTimeToSeconds(
          meeting.endTime
        )
      : meeting.endTime,

    meeting.location.trim(),

    meeting.effectiveStartDate,

    meeting.effectiveEndDate,
  ]);
}


// =========================================================
// CLASS FORM CHANGE DETECTION
// =========================================================

export function hasAthleteClassChanges(
  original: AthleteClassFormValues,
  updated: AthleteClassFormValues
): boolean {
  if (
    original.courseName.trim() !==
      updated.courseName.trim() ||

    original.courseCode.trim() !==
      updated.courseCode.trim() ||

    original.deliveryMode !==
      updated.deliveryMode ||

    original.notes.trim() !==
      updated.notes.trim() ||

    original.meetings.length !==
      updated.meetings.length
  ) {
    return true;
  }

  const originalMeetings =
    original.meetings
      .map(normalizeMeetingForComparison)
      .sort();

  const updatedMeetings =
    updated.meetings
      .map(normalizeMeetingForComparison)
      .sort();

  return originalMeetings.some(
    (meeting, index) =>
      meeting !== updatedMeetings[index]
  );
}