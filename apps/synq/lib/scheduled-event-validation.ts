import { z } from "zod";

import {
  scheduledEventTimeToSeconds,
  DEFAULT_SCHEDULED_EVENT_TYPE,
  type CreateScheduledEventInput,
  type UpdateScheduledEventInput,
  type ScheduledEvent,
} from "@repo/supabase/types/scheduled-events";


// =========================================================
// CONSTANTS
// =========================================================

export const SCHEDULED_EVENT_TITLE_MAX_LENGTH = 100;

export const SCHEDULED_EVENT_LOCATION_MAX_LENGTH = 200;

export const SCHEDULED_EVENT_NOTES_MAX_LENGTH = 2000;


// =========================================================
// BASE SCHEMAS
// =========================================================

export const scheduledEventIdSchema =
  z.string().uuid();

export const scheduledEventTeamIdSchema =
  z.string().uuid();

export const scheduledEventTypeSchema = z.enum([
  "practice",
  "individual",
  "bullpen",
  "lift",
  "meeting",
  "game",
  "other",
]);


// =========================================================
// DATE VALIDATION
// =========================================================

export const scheduledEventDateSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Enter a valid event date."
  )
  .refine(
    (value) => {
      const date = new Date(
        `${value}T00:00:00.000Z`
      );

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value &&
        value >= "0001-01-01"
      );
    },
    "Enter a valid calendar date."
  );


// =========================================================
// TIME VALIDATION
// =========================================================

export const scheduledEventTimeSchema = z
  .string()
  .regex(
    /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/,
    "Enter a valid time."
  );


// =========================================================
// PRACTICE GROUP VALIDATION
// =========================================================

export const scheduledEventPracticeGroupIdsSchema =
  z
    .array(z.string().uuid())
    .min(
      1,
      "Select at least one practice group."
    )
    .refine(
      (ids) =>
        new Set(ids).size === ids.length,
      "Duplicate practice groups are not allowed."
    );


// =========================================================
// BASE SCHEDULED EVENT SCHEMA
// =========================================================

const scheduledEventBaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(
      1,
      "An event title is required."
    )
    .max(
      SCHEDULED_EVENT_TITLE_MAX_LENGTH,
      "Event title cannot exceed 100 characters."
    ),

  eventType: scheduledEventTypeSchema,

  eventDate: scheduledEventDateSchema,

  startTime: scheduledEventTimeSchema,

  endTime: scheduledEventTimeSchema,

  location: z
    .string()
    .trim()
    .max(
      SCHEDULED_EVENT_LOCATION_MAX_LENGTH,
      "Location cannot exceed 200 characters."
    ),

  notes: z
    .string()
    .trim()
    .max(
      SCHEDULED_EVENT_NOTES_MAX_LENGTH,
      "Notes cannot exceed 2000 characters."
    ),

  practiceGroupIds:
    scheduledEventPracticeGroupIdsSchema,
});


// =========================================================
// TIME RANGE VALIDATION
// =========================================================

function hasValidScheduledEventTimeRange(
  values: {
    startTime: string;
    endTime: string;
  }
): boolean {
  try {
    return (
      scheduledEventTimeToSeconds(
        values.endTime
      ) >
      scheduledEventTimeToSeconds(
        values.startTime
      )
    );
  } catch {
    return false;
  }
}


// =========================================================
// CREATE SCHEDULED EVENT SCHEMA
// =========================================================

export const createScheduledEventSchema =
  scheduledEventBaseSchema.refine(
    hasValidScheduledEventTimeRange,
    {
      message:
        "End time must be after start time.",
      path: ["endTime"],
    }
  );


// =========================================================
// UPDATE SCHEDULED EVENT SCHEMA
// =========================================================

export const updateScheduledEventSchema =
  scheduledEventBaseSchema
    .extend({
      scheduledEventId:
        scheduledEventIdSchema,
    })
    .refine(
      hasValidScheduledEventTimeRange,
      {
        message:
          "End time must be after start time.",
        path: ["endTime"],
      }
    );


// =========================================================
// DELETE SCHEDULED EVENT SCHEMA
// =========================================================

export const deleteScheduledEventSchema =
  z.object({
    scheduledEventId:
      scheduledEventIdSchema,
  });


// =========================================================
// FORM TYPES
// =========================================================

export type ScheduledEventFormValues =
  CreateScheduledEventInput;

export type ScheduledEventFormMode =
  | "create"
  | "edit";


// =========================================================
// VALIDATION RESULT TYPES
// =========================================================

export type ScheduledEventFieldErrors =
  Partial<
    Record<
      keyof UpdateScheduledEventInput,
      string
    >
  >;

export type ScheduledEventValidationResult =
  | {
      success: true;
      fieldErrors: ScheduledEventFieldErrors;
    }
  | {
      success: false;
      fieldErrors: ScheduledEventFieldErrors;
      error: string;
    };


// =========================================================
// CREATE INITIAL FORM VALUES
// =========================================================

export function createEmptyScheduledEventForm(
  eventDate: string
): ScheduledEventFormValues {
  return {
    title: "",

    eventType:
      DEFAULT_SCHEDULED_EVENT_TYPE,

    eventDate,

    startTime: "15:00",
    endTime: "16:00",

    location: "",
    notes: "",

    practiceGroupIds: [],
  };
}


// =========================================================
// GET EXISTING EVENT FORM VALUES
// =========================================================

export function getScheduledEventFormValues(
  event: ScheduledEvent
): ScheduledEventFormValues {
  return {
    title: event.title,

    eventType: event.eventType,

    eventDate: event.eventDate,

    startTime: event.startTime,
    endTime: event.endTime,

    location: event.location ?? "",
    notes: event.notes ?? "",

    practiceGroupIds: [
      ...event.practiceGroupIds,
    ],
  };
}


// =========================================================
// NORMALIZE PRACTICE GROUP IDS
// =========================================================

export function normalizeScheduledEventGroupIds(
  ids: readonly string[]
): string[] {
  return [...new Set(ids)].sort();
}


// =========================================================
// FORM CHANGE DETECTION
// =========================================================

export function hasScheduledEventFormChanges(
  original: ScheduledEventFormValues,
  current: ScheduledEventFormValues
): boolean {
  const originalGroupIds =
    normalizeScheduledEventGroupIds(
      original.practiceGroupIds
    );

  const currentGroupIds =
    normalizeScheduledEventGroupIds(
      current.practiceGroupIds
    );

  let timesChanged: boolean;

  try {
    timesChanged =
      scheduledEventTimeToSeconds(
        original.startTime
      ) !==
        scheduledEventTimeToSeconds(
          current.startTime
        ) ||
      scheduledEventTimeToSeconds(
        original.endTime
      ) !==
        scheduledEventTimeToSeconds(
          current.endTime
        );
  } catch {
    timesChanged =
      original.startTime !==
        current.startTime ||
      original.endTime !==
        current.endTime;
  }

  return (
    original.title.trim() !==
      current.title.trim() ||

    original.eventType !==
      current.eventType ||

    original.eventDate !==
      current.eventDate ||

    timesChanged ||

    original.location.trim() !==
      current.location.trim() ||

    original.notes.trim() !==
      current.notes.trim() ||

    JSON.stringify(originalGroupIds) !==
      JSON.stringify(currentGroupIds)
  );
}


// =========================================================
// FIELD ERROR EXTRACTION
// =========================================================

function getScheduledEventFieldErrors(
  error: z.ZodError
): ScheduledEventFieldErrors {
  const fieldErrors:
    ScheduledEventFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (
      typeof field === "string" &&
      !fieldErrors[
        field as keyof UpdateScheduledEventInput
      ]
    ) {
      fieldErrors[
        field as keyof UpdateScheduledEventInput
      ] = issue.message;
    }
  }

  return fieldErrors;
}


// =========================================================
// VALIDATE CREATE FORM
// =========================================================

export function validateCreateScheduledEventForm(
  values: ScheduledEventFormValues
): ScheduledEventValidationResult {
  const result =
    createScheduledEventSchema.safeParse(
      values
    );

  if (!result.success) {
    return {
      success: false,

      fieldErrors:
        getScheduledEventFieldErrors(
          result.error
        ),

      error:
        result.error.issues[0]?.message ??
        "Please review the event information.",
    };
  }

  return {
    success: true,
    fieldErrors: {},
  };
}


// =========================================================
// VALIDATE UPDATE FORM
// =========================================================

export function validateUpdateScheduledEventForm(
  values: UpdateScheduledEventInput
): ScheduledEventValidationResult {
  const result =
    updateScheduledEventSchema.safeParse(
      values
    );

  if (!result.success) {
    return {
      success: false,

      fieldErrors:
        getScheduledEventFieldErrors(
          result.error
        ),

      error:
        result.error.issues[0]?.message ??
        "Please review the event information.",
    };
  }

  return {
    success: true,
    fieldErrors: {},
  };
}


// =========================================================
// CREATE INPUT CONVERSION
// =========================================================

export function toCreateScheduledEventInput(
  values: ScheduledEventFormValues
): CreateScheduledEventInput {
  return createScheduledEventSchema.parse(
    values
  );
}



export function toUpdateScheduledEventInput(
  scheduledEventId: string,
  values: ScheduledEventFormValues
): UpdateScheduledEventInput {
  return updateScheduledEventSchema.parse({
    ...values,
    scheduledEventId,
  });
}