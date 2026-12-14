import { z } from "zod";


// =========================================================
// WORKING TERM SELECTION VALIDATION
// =========================================================

export const workingAcademicTermSchema =
  z.object({
    teamId: z
      .string()
      .uuid("Invalid team identifier."),

    academicTermId: z
      .string()
      .uuid("Invalid academic term identifier.")
      .nullable(),
  });


// =========================================================
// VALIDATED INPUT TYPE
// =========================================================

export type WorkingAcademicTermFormValues =
  z.infer<
    typeof workingAcademicTermSchema
  >;


// =========================================================
// SELECTION CHANGE DETECTION
// =========================================================

export function hasWorkingAcademicTermChanged(
  currentAcademicTermId: string | null,

  requestedAcademicTermId: string | null
): boolean {
  return (
    currentAcademicTermId !==
    requestedAcademicTermId
  );
}