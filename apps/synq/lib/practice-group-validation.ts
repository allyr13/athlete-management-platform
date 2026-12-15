import { z } from "zod";

import {
  DEFAULT_PRACTICE_GROUP_COLOR,
  type PracticeGroup,
  type PracticeGroupMembershipType,
} from "@repo/supabase/types/practice-groups";


// =========================================================
// VALIDATION CONSTANTS
// =========================================================

export const PRACTICE_GROUP_NAME_MAX_LENGTH = 100;

export const PRACTICE_GROUP_DESCRIPTION_MAX_LENGTH = 1000;

export const PRACTICE_GROUP_MAX_SORT_ORDER = 2147483647;


// =========================================================
// BASIC FIELD SCHEMAS
// =========================================================

export const practiceGroupIdSchema = z
  .string()
  .uuid("Invalid practice group ID.");

export const practiceGroupTeamIdSchema = z
  .string()
  .uuid("Invalid team ID.");

export const practiceGroupPositionIdSchema = z
  .string()
  .uuid("Invalid position ID.");

export const practiceGroupAthleteIdSchema = z
  .string()
  .uuid("Invalid athlete ID.");


// =========================================================
// MEMBERSHIP TYPE
// =========================================================

export const practiceGroupMembershipTypeSchema =
  z.enum([
    "all_roster",
    "position_based",
    "manual",
  ]);


// =========================================================
// GROUP NAME
// =========================================================

export const practiceGroupNameSchema = z
  .string()
  .trim()
  .min(
    1,
    "Practice group name is required."
  )
  .max(
    PRACTICE_GROUP_NAME_MAX_LENGTH,
    "Practice group name cannot exceed 100 characters."
  );


// =========================================================
// GROUP DESCRIPTION
// =========================================================

export const practiceGroupDescriptionSchema = z
  .string()
  .trim()
  .max(
    PRACTICE_GROUP_DESCRIPTION_MAX_LENGTH,
    "Description cannot exceed 1000 characters."
  );


// =========================================================
// GROUP COLOR
// =========================================================

export const practiceGroupColorSchema = z
  .string()
  .trim()
  .regex(
    /^#[0-9A-Fa-f]{6}$/,
    "Select a valid hexadecimal color."
  )
  .transform(
    (color) => color.toUpperCase()
  );


// =========================================================
// SORT ORDER
// =========================================================

export const practiceGroupSortOrderSchema = z
  .number()
  .int(
    "Sort order must be a whole number."
  )
  .min(
    0,
    "Sort order cannot be negative."
  )
  .max(
    PRACTICE_GROUP_MAX_SORT_ORDER,
    "Sort order exceeds the supported maximum."
  );


// =========================================================
// POSITION ASSIGNMENTS
// =========================================================

export const practiceGroupPositionIdsSchema = z
  .array(
    practiceGroupPositionIdSchema
  )
  .refine(
    (ids) =>
      new Set(
        ids.map((id) => id.toLowerCase())
      ).size === ids.length,
    {
      message:
        "Duplicate positions are not allowed.",
    }
  );


// =========================================================
// ATHLETE ASSIGNMENTS
// =========================================================

export const practiceGroupAthleteIdsSchema = z
  .array(
    practiceGroupAthleteIdSchema
  )
  .refine(
    (ids) =>
      new Set(
        ids.map((id) => id.toLowerCase())
      ).size === ids.length,
    {
      message:
        "Duplicate athletes are not allowed.",
    }
  );


// =========================================================
// BASE PRACTICE GROUP SCHEMA
// =========================================================

const practiceGroupBaseSchema = z.object({
  name:
    practiceGroupNameSchema,

  description:
    practiceGroupDescriptionSchema,

  membershipType:
    practiceGroupMembershipTypeSchema,

  color:
    practiceGroupColorSchema,

  sortOrder:
    practiceGroupSortOrderSchema,

  positionIds:
    practiceGroupPositionIdsSchema,

  teamAthleteIds:
    practiceGroupAthleteIdsSchema,
});


// =========================================================
// BASE FORM VALUES
// =========================================================

export type PracticeGroupFormValues =
  z.input<
    typeof practiceGroupBaseSchema
  >;


// =========================================================
// CONDITIONAL MEMBERSHIP VALIDATION
// =========================================================

function validatePracticeGroupMembership(
  values: {
    membershipType: PracticeGroupMembershipType;

    positionIds: string[];

    teamAthleteIds: string[];
  },

  context: z.RefinementCtx
): void {

  const {
    membershipType,
    positionIds,
    teamAthleteIds,
  } = values;


  // =======================================================
  // FULL ROSTER GROUP
  // =======================================================

  if (membershipType === "all_roster") {

    if (positionIds.length > 0) {
      context.addIssue({
        code: "custom",

        path: ["positionIds"],

        message:
          "Full roster groups cannot contain position criteria.",
      });
    }

    if (teamAthleteIds.length > 0) {
      context.addIssue({
        code: "custom",

        path: ["teamAthleteIds"],

        message:
          "Full roster groups cannot contain manual athlete assignments.",
      });
    }

    return;
  }


  // =======================================================
  // POSITION-BASED GROUP
  // =======================================================

  if (membershipType === "position_based") {

    if (positionIds.length === 0) {
      context.addIssue({
        code: "custom",

        path: ["positionIds"],

        message:
          "Select at least one position.",
      });
    }

    if (teamAthleteIds.length > 0) {
      context.addIssue({
        code: "custom",

        path: ["teamAthleteIds"],

        message:
          "Position-based groups cannot contain manual athlete assignments.",
      });
    }

    return;
  }


  // =======================================================
  // MANUAL GROUP
  // =======================================================

  if (membershipType === "manual") {

    if (teamAthleteIds.length === 0) {
      context.addIssue({
        code: "custom",

        path: ["teamAthleteIds"],

        message:
          "Select at least one athlete.",
      });
    }

    if (positionIds.length > 0) {
      context.addIssue({
        code: "custom",

        path: ["positionIds"],

        message:
          "Manual groups cannot contain position criteria.",
      });
    }
  }
}


// =========================================================
// CREATE PRACTICE GROUP FORM SCHEMA
// =========================================================

export const createPracticeGroupFormSchema =
  practiceGroupBaseSchema.superRefine(
    validatePracticeGroupMembership
  );


// =========================================================
// CREATE PRACTICE GROUP SCHEMA
// =========================================================

export const createPracticeGroupSchema =
  practiceGroupBaseSchema.superRefine(
    validatePracticeGroupMembership
  );


// =========================================================
// UPDATE PRACTICE GROUP FORM SCHEMA
// =========================================================

export const updatePracticeGroupFormSchema =
  practiceGroupBaseSchema.superRefine(
    validatePracticeGroupMembership
  );


// =========================================================
// UPDATE PRACTICE GROUP SCHEMA
// =========================================================

export const updatePracticeGroupSchema =
  practiceGroupBaseSchema
    .extend({
      practiceGroupId:
        practiceGroupIdSchema,
    })
    .superRefine(
      validatePracticeGroupMembership
    );


// =========================================================
// ACTIVE STATUS SCHEMA
// =========================================================

export const setPracticeGroupActiveSchema =
  z.object({
    practiceGroupId:
      practiceGroupIdSchema,

    isActive:
      z.boolean(),
  });


// =========================================================
// DELETE PRACTICE GROUP SCHEMA
// =========================================================

export const deletePracticeGroupSchema =
  z.object({
    practiceGroupId:
      practiceGroupIdSchema,
  });


// =========================================================
// INFERRED VALIDATION TYPES
// =========================================================

export type CreatePracticeGroupFormValues =
  z.input<
    typeof createPracticeGroupFormSchema
  >;

export type UpdatePracticeGroupFormValues =
  z.input<
    typeof updatePracticeGroupFormSchema
  >;

export type ValidatedCreatePracticeGroupInput =
  z.output<
    typeof createPracticeGroupSchema
  >;

export type ValidatedUpdatePracticeGroupInput =
  z.output<
    typeof updatePracticeGroupSchema
  >;

export type SetPracticeGroupActiveInput =
  z.infer<
    typeof setPracticeGroupActiveSchema
  >;

export type DeletePracticeGroupInput =
  z.infer<
    typeof deletePracticeGroupSchema
  >;


// =========================================================
// CREATE EMPTY PRACTICE GROUP FORM
// =========================================================

export function createEmptyPracticeGroupForm(
  sortOrder = 0,

  color = DEFAULT_PRACTICE_GROUP_COLOR
): PracticeGroupFormValues {
  return {
    name: "",

    description: "",

    membershipType: "manual",

    color,

    sortOrder,

    positionIds: [],

    teamAthleteIds: [],
  };
}


// =========================================================
// GET EXISTING PRACTICE GROUP FORM VALUES
// =========================================================

export function getPracticeGroupFormValues(
  group: PracticeGroup
): PracticeGroupFormValues {
  return {
    name: group.name,

    description:
      group.description ?? "",

    membershipType:
      group.membershipType,

    color:
      group.color,

    sortOrder:
      group.sortOrder,

    positionIds: [
      ...group.positionIds,
    ],

    teamAthleteIds: [
      ...group.teamAthleteIds,
    ],
  };
}


// =========================================================
// NORMALIZE ASSIGNMENT IDS
// =========================================================

export function normalizePracticeGroupIds(
  ids: readonly string[]
): string[] {
  return Array.from(
    new Set(
      ids.map(
        (id) => id.toLowerCase()
      )
    )
  ).sort();
}


// =========================================================
// COMPARE ASSIGNMENT IDS
// =========================================================

function haveSamePracticeGroupIds(
  first: readonly string[],

  second: readonly string[]
): boolean {
  const firstIds =
    normalizePracticeGroupIds(first);

  const secondIds =
    normalizePracticeGroupIds(second);

  if (
    firstIds.length !== secondIds.length
  ) {
    return false;
  }

  return firstIds.every(
    (id, index) =>
      id === secondIds[index]
  );
}


// =========================================================
// DETECT PRACTICE GROUP CHANGES
// =========================================================

export function hasPracticeGroupChanges(
  original: PracticeGroupFormValues,

  updated: PracticeGroupFormValues
): boolean {
  return (

    original.name.trim() !==
      updated.name.trim() ||

    original.description.trim() !==
      updated.description.trim() ||

    original.membershipType !==
      updated.membershipType ||

    original.color.toUpperCase() !==
      updated.color.toUpperCase() ||

    original.sortOrder !==
      updated.sortOrder ||

    !haveSamePracticeGroupIds(
      original.positionIds,
      updated.positionIds
    ) ||

    !haveSamePracticeGroupIds(
      original.teamAthleteIds,
      updated.teamAthleteIds
    )
  );
}


// =========================================================
// VALIDATION ERROR UTILITIES
// =========================================================

export type PracticeGroupValidationResult =
  | {
      success: true;
    }
  | {
      success: false;

      error: string;
    };


// =========================================================
// VALIDATE CREATE FORM
// =========================================================

export function validateCreatePracticeGroupForm(
  values: PracticeGroupFormValues
): PracticeGroupValidationResult {
  const result =
    createPracticeGroupFormSchema.safeParse(
      values
    );

  if (!result.success) {
    return {
      success: false,

      error:
        result.error.issues[0]?.message ??
        "Invalid practice group configuration.",
    };
  }

  return {
    success: true,
  };
}


// =========================================================
// VALIDATE UPDATE FORM
// =========================================================

export function validateUpdatePracticeGroupForm(
  values: PracticeGroupFormValues
): PracticeGroupValidationResult {
  const result =
    updatePracticeGroupFormSchema.safeParse(
      values
    );

  if (!result.success) {
    return {
      success: false,

      error:
        result.error.issues[0]?.message ??
        "Invalid practice group configuration.",
    };
  }

  return {
    success: true,
  };
}