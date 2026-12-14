import { z } from "zod";

// =========================================================
// POSITION ASSIGNMENT VALIDATION
// =========================================================

export const positionAssignmentSchema = z
  .object({
    teamAthleteId: z
      .string()
      .uuid("Invalid athlete identifier."),

    positionIds: z.array(
      z.string().uuid("Invalid position identifier.")
    ),

    primaryPositionId: z
      .string()
      .uuid("Invalid primary position identifier.")
      .nullable(),
  })
  .superRefine((values, context) => {
    const {
      positionIds,
      primaryPositionId,
    } = values;

    // =====================================================
    // PREVENT DUPLICATE POSITIONS
    // =====================================================

    const uniquePositions = new Set(positionIds);

    if (
      uniquePositions.size !== positionIds.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["positionIds"],
        message:
          "Duplicate positions are not allowed.",
      });
    }

    // =====================================================
    // NO POSITIONS SELECTED
    // =====================================================

    if (positionIds.length === 0) {
      if (primaryPositionId !== null) {
        context.addIssue({
          code: "custom",
          path: ["primaryPositionId"],
          message:
            "A primary position cannot be assigned without selecting a position.",
        });
      }

      return;
    }

    // =====================================================
    // PRIMARY POSITION REQUIRED
    // =====================================================

    if (primaryPositionId === null) {
      context.addIssue({
        code: "custom",
        path: ["primaryPositionId"],
        message:
          "Select a primary position.",
      });

      return;
    }

    // =====================================================
    // PRIMARY MUST BE A SELECTED POSITION
    // =====================================================

    if (
      !positionIds.includes(primaryPositionId)
    ) {
      context.addIssue({
        code: "custom",
        path: ["primaryPositionId"],
        message:
          "The primary position must be one of the selected positions.",
      });
    }
  });

// =========================================================
// TYPES
// =========================================================

export type PositionAssignmentInput = z.infer<
  typeof positionAssignmentSchema
>;

export type PositionFormValues = Omit<
  PositionAssignmentInput,
  "teamAthleteId"
>;

// =========================================================
// DEFAULT FORM VALUES
// =========================================================

export const EMPTY_POSITION_FORM: PositionFormValues = {
  positionIds: [],
  primaryPositionId: null,
};

// =========================================================
// ROSTER ELIGIBILITY
// =========================================================

export function canModifyAthletePositions(
  rosterStatus: string,
  isAthleteActive: boolean
): boolean {
  return (
    isAthleteActive &&
    (
      rosterStatus === "active" ||
      rosterStatus === "inactive" ||
      rosterStatus === "redshirt"
    )
  );
}

// =========================================================
// DETECT POSITION CHANGES
// =========================================================

export function havePositionsChanged(
  original: PositionFormValues,
  updated: PositionFormValues
): boolean {
  if (
    original.primaryPositionId !==
    updated.primaryPositionId
  ) {
    return true;
  }

  if (
    original.positionIds.length !==
    updated.positionIds.length
  ) {
    return true;
  }

  const originalIds = new Set(
    original.positionIds
  );

  return updated.positionIds.some(
    (positionId) =>
      !originalIds.has(positionId)
  );
}