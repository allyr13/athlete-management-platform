
import { z } from "zod";

import {
  SCHEDULED_EVENT_TYPES,
} from "@repo/supabase/types/scheduled-events";

import {
  SCHEDULING_REQUIREMENT_LIMITS,
  hasFeasibleSchedulingFrequency,
  hasFeasibleSchedulingTimeWindow,
} from "@repo/supabase/types/scheduling-requirements";


// =========================================================
// IDENTIFIERS
// =========================================================

export const schedulingRequirementIdSchema =
  z.string().uuid("Invalid scheduling requirement ID.");

export const schedulingRequirementTeamIdSchema =
  z.string().uuid("Invalid team ID.");


// =========================================================
// EVENT TYPE
// =========================================================

export const schedulingRequirementEventTypeSchema =
  z.custom<
    (typeof SCHEDULED_EVENT_TYPES)[number]["value"]
  >(
    (value) =>
      SCHEDULED_EVENT_TYPES.some(
        (type) => type.value === value
      ),
    {
      message: "Select a valid event type.",
    }
  );


// =========================================================
// WEEKDAYS AND PRIORITY
// =========================================================

export const schedulingWeekdaySchema =
  z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
  ]);

export const schedulingPrioritySchema =
  z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]);


// =========================================================
// TIME VALIDATION
// =========================================================

export const schedulingRequirementTimeSchema =
  z.string().regex(
    /^(?:(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?|24:00(?::00(?:\.0{1,6})?)?)$/,
    "Enter a valid time."
  );


// =========================================================
// PRACTICE GROUP VALIDATION
// =========================================================

export const schedulingRequirementPracticeGroupIdsSchema =
  z.array(
    z.string().uuid("Invalid practice group.")
  )
    .min(
      1,
      "Select at least one practice group."
    )
    .refine(
      (ids) =>
        new Set(ids).size === ids.length,
      "Practice groups cannot be duplicated."
    );


// =========================================================
// BASE REQUIREMENT SCHEMA
// =========================================================

const schedulingRequirementBaseSchema =
  z.object({

    name: z.string()
      .trim()
      .min(1, "Enter a requirement name.")
      .max(100),

    description: z.string()
      .trim()
      .max(2000),

    eventType:
      schedulingRequirementEventTypeSchema,

    location: z.string()
      .trim()
      .max(200),

    notes: z.string()
      .trim()
      .max(2000),

    durationMinutes: z.number()
      .int()
      .min(15)
      .max(720)
      .multipleOf(
        15,
        "Duration must use 15-minute increments."
      ),

    sessionsPerWeek: z.number()
      .int()
      .min(1)
      .max(21),

    allowedDays: z.array(
      schedulingWeekdaySchema
    )
      .min(1, "Select at least one allowed day.")
      .max(7)
      .refine(
        (days) =>
          new Set(days).size === days.length,
        "Allowed days cannot be duplicated."
      ),

    preferredDays: z.array(
      schedulingWeekdaySchema
    )
      .max(7)
      .refine(
        (days) =>
          new Set(days).size === days.length,
        "Preferred days cannot be duplicated."
      ),

    earliestStartTime:
      schedulingRequirementTimeSchema,

    latestEndTime:
      schedulingRequirementTimeSchema,

    priority:
      schedulingPrioritySchema,

    maxSessionsPerDay: z.number()
      .int()
      .min(1)
      .max(3),

    minDaysBetweenSessions: z.number()
      .int()
      .min(0)
      .max(6),

    practiceGroupIds:
      schedulingRequirementPracticeGroupIdsSchema,

    sortOrder: z.number()
      .int()
      .min(0)
      .max(2147483647),

    isActive: z.boolean(),
  });


// =========================================================
// CROSS-FIELD VALIDATION
// =========================================================

function validateSchedulingRequirement(
  values: z.infer<
    typeof schedulingRequirementBaseSchema
  >,
  context: z.RefinementCtx
) {
  const allowedDays = new Set(
    values.allowedDays
  );

  const invalidPreferredDays =
    values.preferredDays.some(
      (day) => !allowedDays.has(day)
    );

  if (invalidPreferredDays) {
    context.addIssue({
      code: "custom",
      path: ["preferredDays"],
      message:
        "Preferred days must also be allowed days.",
    });
  }

  const hasValidTimeWindow =
    hasFeasibleSchedulingTimeWindow(
      values
    );

  if (!hasValidTimeWindow) {
    context.addIssue({
      code: "custom",
      path: ["latestEndTime"],
      message:
        "The scheduling window must accommodate the session duration.",
    });
  }

  if (
    hasValidTimeWindow &&
    !hasFeasibleSchedulingFrequency(values)
  ) {
    context.addIssue({
      code: "custom",
      path: ["sessionsPerWeek"],
      message:
        "The requested weekly sessions cannot fit within the selected scheduling constraints.",
    });
  }
}


// =========================================================
// CREATE REQUIREMENT
// =========================================================

export const createSchedulingRequirementSchema =
  schedulingRequirementBaseSchema.superRefine(
    validateSchedulingRequirement
  );


// =========================================================
// UPDATE REQUIREMENT
// =========================================================

export const updateSchedulingRequirementSchema =
  schedulingRequirementBaseSchema
    .extend({
      schedulingRequirementId:
        schedulingRequirementIdSchema,
    })
    .superRefine(
      validateSchedulingRequirement
    );


// =========================================================
// UPDATE REQUIREMENT STATUS
// =========================================================

export const setSchedulingRequirementStatusSchema =
  z.object({
    schedulingRequirementId:
      schedulingRequirementIdSchema,

    isActive: z.boolean(),
  });


// =========================================================
// DELETE REQUIREMENT
// =========================================================

export const deleteSchedulingRequirementSchema =
  z.object({
    schedulingRequirementId:
      schedulingRequirementIdSchema,
  });


// =========================================================
// FORM TYPES
// =========================================================

export type SchedulingRequirementFormValues =
  z.infer<
    typeof createSchedulingRequirementSchema
  >;

export type SchedulingRequirementFormErrors =
  Partial<
    Record<
      keyof SchedulingRequirementFormValues,
      string
    >
  >;


// =========================================================
// VALIDATION ERROR HELPERS
// =========================================================

export function getSchedulingRequirementFormErrors(
  error: z.ZodError
): SchedulingRequirementFormErrors {
  const errors:
    SchedulingRequirementFormErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field !== "string") {
      continue;
    }

    const key =
      field as keyof SchedulingRequirementFormValues;

    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }

  return errors;
}

export function getSchedulingRequirementValidationError(
  error: z.ZodError
): string {
  return (
    error.issues[0]?.message ??
    "Invalid scheduling requirement."
  );
}
