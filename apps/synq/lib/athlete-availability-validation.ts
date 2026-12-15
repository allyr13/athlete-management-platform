import { z } from "zod";

import {
  classTimeToSeconds,
} from "@repo/supabase/types/class-schedules";

import {
  isValidClassDate,
  isValidClassTime,
  hasWeekdayOccurrence,
} from "./class-schedule-validation";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";


// =========================================================
// ENUM SCHEMAS
// =========================================================

export const availabilityTypeSchema = z.enum([
  "unavailable",
  "preferred",
  "avoid",
]);

export const availabilityRecurrenceSchema = z.enum([
  "one_time",
  "weekly",
  "daily",
]);

export const availabilityWeekdaySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);

export const availabilityPrioritySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);


// =========================================================
// DATE AND TIME SCHEMAS
// =========================================================

const availabilityDateSchema = z
  .string()
  .refine(
    isValidClassDate,
    "Enter a valid date."
  );

const availabilityTimeSchema = z
  .string()
  .refine(
    isValidClassTime,
    "Enter a valid time."
  )
  .nullable();


// =========================================================
// BASE AVAILABILITY SCHEMA
// =========================================================

const availabilityBaseSchema = z.object({

  title: z
    .string()
    .trim()
    .min(
      1,
      "Availability title is required."
    )
    .max(
      150,
      "Title cannot exceed 150 characters."
    ),

  description: z
    .string()
    .trim()
    .max(
      2000,
      "Description cannot exceed 2000 characters."
    ),

  availabilityType:
    availabilityTypeSchema,

  recurrenceType:
    availabilityRecurrenceSchema,

  isAllDay:
    z.boolean(),

  startTime:
    availabilityTimeSchema,

  endTime:
    availabilityTimeSchema,

  effectiveStartDate:
    availabilityDateSchema,

  effectiveEndDate:
    availabilityDateSchema,

  priority:
    availabilityPrioritySchema,

});


// =========================================================
// BASE VALIDATION TYPES
// =========================================================

type AvailabilityBaseValues =
  z.infer<typeof availabilityBaseSchema>;

type AvailabilityWeekday =
  z.infer<typeof availabilityWeekdaySchema>;


// =========================================================
// SHARED VALIDATION
// =========================================================

function validateAvailabilityBase(
  values: AvailabilityBaseValues,
  ctx: z.RefinementCtx
): void {

  const validDates =
    isValidClassDate(
      values.effectiveStartDate
    ) &&
    isValidClassDate(
      values.effectiveEndDate
    );


  // EFFECTIVE DATE ORDER

  if (
    validDates &&
    values.effectiveEndDate <
      values.effectiveStartDate
  ) {

    ctx.addIssue({
      code: "custom",
      path: ["effectiveEndDate"],
      message:
        "End date cannot be before the start date.",
    });

  }


  // ONE-TIME RECURRENCE

  if (
    values.recurrenceType === "one_time" &&
    values.effectiveStartDate !==
      values.effectiveEndDate
  ) {

    ctx.addIssue({
      code: "custom",
      path: ["effectiveEndDate"],
      message:
        "One-time availability must occur on a single date.",
    });

  }


  // ALL-DAY CONFIGURATION

  if (values.isAllDay) {

    if (
      values.startTime !== null ||
      values.endTime !== null
    ) {

      ctx.addIssue({
        code: "custom",
        path: ["startTime"],
        message:
          "All-day availability cannot contain start or end times.",
      });

    }

    return;

  }


  // TIMED CONFIGURATION

  if (values.startTime === null) {

    ctx.addIssue({
      code: "custom",
      path: ["startTime"],
      message:
        "Start time is required.",
    });

  }

  if (values.endTime === null) {

    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message:
        "End time is required.",
    });

  }


  // TIME ORDER

  if (
    values.startTime !== null &&
    values.endTime !== null &&
    isValidClassTime(values.startTime) &&
    isValidClassTime(values.endTime)
  ) {

    const startSeconds =
      classTimeToSeconds(
        values.startTime
      );

    const endSeconds =
      classTimeToSeconds(
        values.endTime
      );

    if (endSeconds <= startSeconds) {

      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message:
          "End time must be after the start time.",
      });

    }

  }

}


// =========================================================
// WEEKDAY OCCURRENCE VALIDATION
// =========================================================

function validateAvailabilityWeekdays(
  values: AvailabilityBaseValues,

  days: AvailabilityWeekday[],

  path: string,

  ctx: z.RefinementCtx
): void {

  if (values.recurrenceType !== "weekly") {

    if (days.length > 0) {

      ctx.addIssue({
        code: "custom",
        path: [path],
        message:
          "Weekdays are only supported for weekly availability.",
      });

    }

    return;

  }


  // REQUIRE AT LEAST ONE WEEKDAY

  if (days.length === 0) {

    ctx.addIssue({
      code: "custom",
      path: [path],
      message:
        "Select at least one weekday.",
    });

    return;

  }


  // PREVENT DUPLICATE WEEKDAYS

  if (
    new Set(days).size !== days.length
  ) {

    ctx.addIssue({
      code: "custom",
      path: [path],
      message:
        "Duplicate weekdays are not allowed.",
    });

  }


  // VALIDATE EFFECTIVE DATES FIRST

  if (
    !isValidClassDate(
      values.effectiveStartDate
    ) ||

    !isValidClassDate(
      values.effectiveEndDate
    ) ||

    values.effectiveEndDate <
      values.effectiveStartDate
  ) {
    return;
  }


  // ENSURE SELECTED DAYS OCCUR

  for (const day of days) {

    if (
      !hasWeekdayOccurrence(
        day,
        values.effectiveStartDate,
        values.effectiveEndDate
      )
    ) {

      ctx.addIssue({
        code: "custom",
        path: [path],
        message:
          "A selected weekday does not occur within the effective date range.",
      });

      break;

    }

  }

}


// =========================================================
// CREATE FORM BASE
// =========================================================

const createAvailabilityFormBaseSchema =
  availabilityBaseSchema.extend({

    daysOfWeek: z
      .array(
        availabilityWeekdaySchema
      )
      .max(
        7,
        "Select no more than seven weekdays."
      ),

  });


// =========================================================
// CREATE FORM VALIDATION
// =========================================================

type CreateAvailabilityFormBaseValues =
  z.infer<
    typeof createAvailabilityFormBaseSchema
  >;

function validateCreateAvailability(
  values: CreateAvailabilityFormBaseValues,
  ctx: z.RefinementCtx
): void {

  validateAvailabilityBase(
    values,
    ctx
  );

  validateAvailabilityWeekdays(
    values,
    values.daysOfWeek,
    "daysOfWeek",
    ctx
  );

}


// =========================================================
// CREATE FORM SCHEMA
// =========================================================

export const createAvailabilityFormSchema =
  createAvailabilityFormBaseSchema
    .superRefine(
      validateCreateAvailability
    );


// =========================================================
// CREATE SERVER ACTION SCHEMA
// =========================================================

export const createAthleteAvailabilitySchema =
  createAvailabilityFormBaseSchema
    .extend({

      teamAthleteId: z
        .string()
        .uuid(
          "Invalid athlete identifier."
        ),

    })
    .superRefine(
      validateCreateAvailability
    );


// =========================================================
// UPDATE FORM BASE
// =========================================================

const updateAvailabilityFormBaseSchema =
  availabilityBaseSchema.extend({

    dayOfWeek:
      availabilityWeekdaySchema.nullable(),

  });


// =========================================================
// UPDATE FORM VALIDATION
// =========================================================

type UpdateAvailabilityFormBaseValues =
  z.infer<
    typeof updateAvailabilityFormBaseSchema
  >;

function validateUpdateAvailability(
  values: UpdateAvailabilityFormBaseValues,
  ctx: z.RefinementCtx
): void {

  validateAvailabilityBase(
    values,
    ctx
  );

  const days =
    values.dayOfWeek === null

      ? []

      : [values.dayOfWeek];

  validateAvailabilityWeekdays(
    values,
    days,
    "dayOfWeek",
    ctx
  );

}


// =========================================================
// UPDATE FORM SCHEMA
// =========================================================

export const updateAvailabilityFormSchema =
  updateAvailabilityFormBaseSchema
    .superRefine(
      validateUpdateAvailability
    );


// =========================================================
// UPDATE SERVER ACTION SCHEMA
// =========================================================

export const updateAthleteAvailabilitySchema =
  updateAvailabilityFormBaseSchema
    .extend({

      availabilityId: z
        .string()
        .uuid(
          "Invalid availability identifier."
        ),

    })
    .superRefine(
      validateUpdateAvailability
    );


// =========================================================
// ACTIVATION SCHEMA
// =========================================================

export const setAthleteAvailabilityActiveSchema =
  z.object({

    availabilityId: z
      .string()
      .uuid(
        "Invalid availability identifier."
      ),

    isActive:
      z.boolean(),

  });


// =========================================================
// DELETE SCHEMA
// =========================================================

export const deleteAthleteAvailabilitySchema =
  z.object({

    availabilityId: z
      .string()
      .uuid(
        "Invalid availability identifier."
      ),

  });


// =========================================================
// TEAM IDENTIFIER SCHEMA
// =========================================================

export const availabilityTeamIdSchema =
  z
    .string()
    .uuid(
      "Invalid team identifier."
    );


// =========================================================
// EXPORTED FORM TYPES
// =========================================================

export type CreateAvailabilityFormValues =
  z.infer<
    typeof createAvailabilityFormSchema
  >;

export type UpdateAvailabilityFormValues =
  z.infer<
    typeof updateAvailabilityFormSchema
  >;


// =========================================================
// CREATE EMPTY FORM
// =========================================================

export function createEmptyAvailabilityForm(
  defaultDate: string
): CreateAvailabilityFormValues {

  return {

    title: "",

    description: "",

    availabilityType:
      "unavailable",

    recurrenceType:
      "one_time",

    daysOfWeek: [],

    isAllDay:
      false,

    startTime:
      "09:00",

    endTime:
      "10:00",

    effectiveStartDate:
      defaultDate,

    effectiveEndDate:
      defaultDate,

    priority:
      3,

  };

}


// =========================================================
// GET EXISTING RULE FORM VALUES
// =========================================================

export function getAvailabilityFormValues(
  availability: AthleteAvailability
): UpdateAvailabilityFormValues {

  return {

    title:
      availability.title,

    description:
      availability.description ?? "",

    availabilityType:
      availability.availabilityType,

    recurrenceType:
      availability.recurrenceType,

    dayOfWeek:
      availability.dayOfWeek,

    isAllDay:
      availability.isAllDay,

    startTime:
      availability.startTime,

    endTime:
      availability.endTime,

    effectiveStartDate:
      availability.effectiveStartDate,

    effectiveEndDate:
      availability.effectiveEndDate,

    priority:
      availability.priority,

  };

}


// =========================================================
// NORMALIZE TIME FOR COMPARISON
// =========================================================

function normalizeAvailabilityTime(
  value: string | null
): number | string | null {

  if (value === null) {
    return null;
  }

  if (!isValidClassTime(value)) {
    return value;
  }

  return classTimeToSeconds(value);

}


// =========================================================
// NORMALIZE FORM VALUES FOR COMPARISON
// =========================================================

function normalizeAvailabilityForm(
  values: UpdateAvailabilityFormValues
) {

  return {

    title:
      values.title.trim(),

    description:
      values.description.trim(),

    availabilityType:
      values.availabilityType,

    recurrenceType:
      values.recurrenceType,

    dayOfWeek:
      values.recurrenceType === "weekly"

        ? values.dayOfWeek

        : null,

    isAllDay:
      values.isAllDay,

    startTime:
      values.isAllDay

        ? null

        : normalizeAvailabilityTime(
            values.startTime
          ),

    endTime:
      values.isAllDay

        ? null

        : normalizeAvailabilityTime(
            values.endTime
          ),

    effectiveStartDate:
      values.effectiveStartDate,

    effectiveEndDate:
      values.effectiveEndDate,

    priority:
      values.availabilityType === "unavailable"

        ? 3

        : values.priority,

  };

}


// =========================================================
// DETECT FORM CHANGES
// =========================================================

export function hasAvailabilityChanges(
  original: UpdateAvailabilityFormValues,
  updated: UpdateAvailabilityFormValues
): boolean {

  return (

    JSON.stringify(
      normalizeAvailabilityForm(
        original
      )
    )

    !==

    JSON.stringify(
      normalizeAvailabilityForm(
        updated
      )
    )

  );

}