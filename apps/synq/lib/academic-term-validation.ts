import { z } from "zod";

// =========================================================
// DATE VALIDATION
// =========================================================

function isValidCalendarDate(
  value: string
): boolean {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  if (value.startsWith("0000-")) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00Z`
  );

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return (
    date.toISOString().slice(0, 10) ===
    value
  );
}

// =========================================================
// BASE VALIDATION
// =========================================================

const academicTermBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      1,
      "Academic term name is required."
    )
    .max(
      100,
      "Academic term name is too long."
    ),

  termType: z.enum([
    "fall",
    "spring",
    "summer",
    "winter",
    "other",
  ]),

  startDate: z
    .string()
    .refine(
      isValidCalendarDate,
      "Enter a valid start date."
    ),

  endDate: z
    .string()
    .refine(
      isValidCalendarDate,
      "Enter a valid end date."
    ),

  description: z
    .string()
    .trim()
    .max(
      1000,
      "Description cannot exceed 1,000 characters."
    ),
});

// =========================================================
// CREATE VALIDATION
// =========================================================

export const academicTermInputSchema =
  academicTermBaseSchema.refine(
    (values) =>
      values.endDate >= values.startDate,
    {
      path: ["endDate"],
      message:
        "End date cannot precede the start date.",
    }
  );

// =========================================================
// UPDATE VALIDATION
// =========================================================

export const updateAcademicTermSchema =
  academicTermBaseSchema
    .extend({
      termId: z
        .string()
        .uuid(
          "Invalid academic term identifier."
        ),
    })
    .refine(
      (values) =>
        values.endDate >= values.startDate,
      {
        path: ["endDate"],
        message:
          "End date cannot precede the start date.",
      }
    );

// =========================================================
// ARCHIVE VALIDATION
// =========================================================

export const archiveAcademicTermSchema =
  z.object({
    termId: z
      .string()
      .uuid(
        "Invalid academic term identifier."
      ),

    isArchived: z.boolean(),
  });

// =========================================================
// FORM TYPES
// =========================================================

export type AcademicTermFormValues =
  z.infer<typeof academicTermInputSchema>;

// =========================================================
// DEFAULT VALUES
// =========================================================

export const EMPTY_ACADEMIC_TERM_FORM:
  AcademicTermFormValues = {
    name: "",
    termType: "fall",
    startDate: "",
    endDate: "",
    description: "",
  };

// =========================================================
// DETECT CHANGES
// =========================================================

export function hasAcademicTermChanges(
  original: AcademicTermFormValues,
  updated: AcademicTermFormValues
): boolean {
  return (
    original.name.trim() !==
      updated.name.trim() ||

    original.termType !==
      updated.termType ||

    original.startDate !==
      updated.startDate ||

    original.endDate !==
      updated.endDate ||

    original.description.trim() !==
      updated.description.trim()
  );
}