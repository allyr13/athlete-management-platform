"use server";

import { revalidatePath } from "next/cache";

import {
  getTeamRoster,
  getSportPositions,
} from "@repo/supabase/queries/athletes";

import {
  getPracticeGroup,
  canManagePracticeGroups,
} from "@repo/supabase/queries/practice-groups";

import {
  isCurrentPracticeGroupAthlete,
  type CreatePracticeGroupInput,
  type UpdatePracticeGroupInput,
} from "@repo/supabase/types/practice-groups";

import {
  practiceGroupTeamIdSchema,
  createPracticeGroupSchema,
  updatePracticeGroupSchema,
  setPracticeGroupActiveSchema,
  deletePracticeGroupSchema,
  normalizePracticeGroupIds,
} from "../../../lib/practice-group-validation";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";


// =========================================================
// SERVER ACTION RESULT TYPES
// =========================================================

export type PracticeGroupActionResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

export type CreatePracticeGroupResult =
  | {
      success: true;
      practiceGroupId: string;
    }
  | {
      success: false;
      error: string;
    };


// =========================================================
// WORKSPACE TYPE
// =========================================================

type PracticeGroupWorkspace =
  Awaited<
    ReturnType<
      typeof requireSynQWorkspace
    >
  >;


// =========================================================
// ERROR HANDLING
// =========================================================

function getPracticeGroupMutationError(
  error: unknown,
  fallback: string
): string {
  if (
    typeof error !== "object" ||
    error === null
  ) {
    return fallback;
  }

  const databaseError = error as {
    code?: string;
    message?: string;
  };


  // =======================================================
  // UNIQUE CONSTRAINT VIOLATION
  // =======================================================

  if (databaseError.code === "23505") {
    return (
      "A practice group with this name already exists."
    );
  }


  // =======================================================
  // FOREIGN KEY VIOLATION
  // =======================================================

  if (databaseError.code === "23503") {
    return (
      "This operation conflicts with an existing record. " +
      "Refresh the page and try again."
    );
  }


  // =======================================================
  // PERMISSION VIOLATION
  // =======================================================

  if (databaseError.code === "42501") {
    return (
      "You do not have permission to manage practice groups."
    );
  }


  // =======================================================
  // VALIDATION VIOLATION
  // =======================================================

  if (
    databaseError.code === "23514" ||
    databaseError.code === "22023" ||
    databaseError.code === "P0001"
  ) {
    return (
      "The practice group configuration is no longer valid. " +
      "Refresh the page and verify your selections."
    );
  }

  return fallback;
}


// =========================================================
// VERIFY WORKSPACE PERMISSIONS
// =========================================================

async function verifyPracticeGroupWorkspace(
  workspace: PracticeGroupWorkspace,
  teamId: string
): Promise<PracticeGroupActionResult> {
  if (
    workspace.activeTeam.id !== teamId
  ) {
    return {
      success: false,

      error:
        "Your active team has changed. Refresh the page and try again.",
    };
  }

  if (
    workspace.activeTeam.organization_id !==
    workspace.activeOrganization.id
  ) {
    return {
      success: false,

      error:
        "The active team does not belong to the active organization.",
    };
  }

  if (!workspace.permissions.canAccess) {
    return {
      success: false,

      error:
        "You do not have access to SynQ for this team.",
    };
  }

  const canManage =
    await canManagePracticeGroups(
      teamId
    );

  if (!canManage) {
    return {
      success: false,

      error:
        "You do not have permission to manage practice groups.",
    };
  }

  return {
    success: true,
  };
}


// =========================================================
// VERIFY PRACTICE GROUP ASSIGNMENTS
// =========================================================

async function verifyPracticeGroupAssignments(
  workspace: PracticeGroupWorkspace,

  input: CreatePracticeGroupInput
): Promise<PracticeGroupActionResult> {

  const team =
    workspace.activeTeam;

  const organization =
    workspace.activeOrganization;


  // =======================================================
  // FULL ROSTER GROUP
  // =======================================================

  if (input.membershipType === "all_roster") {
    return {
      success: true,
    };
  }


  // =======================================================
  // POSITION-BASED GROUP
  // =======================================================

  if (input.membershipType === "position_based") {
    const availablePositions =
      await getSportPositions(
        team.sport_id
      );

    const validPositionIds =
      new Set(
        availablePositions.map(
          (position) =>
            position.id.toLowerCase()
        )
      );

    const invalidPositionIds =
      input.positionIds.filter(
        (positionId) =>
          !validPositionIds.has(
            positionId.toLowerCase()
          )
      );

    if (
      invalidPositionIds.length > 0
    ) {
      return {
        success: false,

        error:
          "One or more selected positions are not available for this team's sport.",
      };
    }

    return {
      success: true,
    };
  }


  // =======================================================
  // MANUAL GROUP
  // =======================================================

  if (input.membershipType === "manual") {
    const roster =
      await getTeamRoster(
        team.id
      );

    const currentRoster =
      roster.filter(
        (athlete) =>
          athlete.teamId === team.id &&
          athlete.organizationId ===
            organization.id &&
          isCurrentPracticeGroupAthlete(
            athlete
          )
      );

    const validAthleteIds =
      new Set(
        currentRoster.map(
          (athlete) =>
            athlete.id.toLowerCase()
        )
      );

    const invalidAthleteIds =
      input.teamAthleteIds.filter(
        (teamAthleteId) =>
          !validAthleteIds.has(
            teamAthleteId.toLowerCase()
          )
      );

    if (
      invalidAthleteIds.length > 0
    ) {
      return {
        success: false,

        error:
          "One or more selected athletes are no longer eligible members of the current roster.",
      };
    }

    return {
      success: true,
    };
  }

  return {
    success: false,

    error:
      "Invalid practice group membership type.",
  };
}


// =========================================================
// REVALIDATE AFFECTED PAGES
// =========================================================

function revalidatePracticeGroupPages(
  practiceGroupId?: string
): void {
  revalidatePath(
    "/practice-groups"
  );

  if (practiceGroupId) {
    revalidatePath(
      `/practice-groups/${practiceGroupId}`
    );
  }

  revalidatePath(
    "/roster"
  );

  revalidatePath(
    "/roster/[athleteId]",
    "page"
  );

  revalidatePath(
    "/availability"
  );

  revalidatePath(
    "/schedule"
  );

  revalidatePath(
    "/dashboard"
  );
}


// =========================================================
// CREATE PRACTICE GROUP
// =========================================================

export async function createPracticeGroup(
  teamId: string,

  input: CreatePracticeGroupInput
): Promise<CreatePracticeGroupResult> {

  // =======================================================
  // VALIDATE TEAM ID
  // =======================================================

  const parsedTeamId =
    practiceGroupTeamIdSchema.safeParse(
      teamId
    );

  if (!parsedTeamId.success) {
    return {
      success: false,

      error:
        parsedTeamId.error.issues[0]?.message ??
        "Invalid team ID.",
    };
  }


  // =======================================================
  // VALIDATE INPUT
  // =======================================================

  const parsed =
    createPracticeGroupSchema.safeParse(
      input
    );

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid practice group configuration.",
    };
  }

  const values =
    parsed.data;


  // =======================================================
  // REQUIRE AUTHENTICATED WORKSPACE
  // =======================================================

  const workspace =
    await requireSynQWorkspace();

  try {

    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    const permissionResult =
      await verifyPracticeGroupWorkspace(
        workspace,
        parsedTeamId.data
      );

    if (!permissionResult.success) {
      return permissionResult;
    }


    // =====================================================
    // VERIFY ASSIGNMENTS
    // =====================================================

    const assignmentResult =
      await verifyPracticeGroupAssignments(
        workspace,
        values
      );

    if (!assignmentResult.success) {
      return assignmentResult;
    }


    // =====================================================
    // CREATE PRACTICE GROUP
    // =====================================================

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc(
          "create_practice_group",
          {
            p_team_id:
              parsedTeamId.data,

            p_name:
              values.name,

            p_description:
              values.description,

            p_membership_type:
              values.membershipType,

            p_color:
              values.color,

            p_sort_order:
              values.sortOrder,

            p_position_ids:
              normalizePracticeGroupIds(
                values.positionIds
              ),

            p_team_athlete_ids:
              normalizePracticeGroupIds(
                values.teamAthleteIds
              ),
          }
        );

    if (error) {
      console.error(
        "Unable to create practice group:",
        error
      );

      return {
        success: false,

        error:
          getPracticeGroupMutationError(
            error,
            "Unable to create the practice group."
          ),
      };
    }

    if (
      typeof data !== "string" ||
      !data
    ) {
      return {
        success: false,

        error:
          "The database did not return a practice group ID. Refresh the page before retrying.",
      };
    }


    // =====================================================
    // REVALIDATE
    // =====================================================

    revalidatePracticeGroupPages(
      data
    );

    return {
      success: true,

      practiceGroupId:
        data,
    };

  } catch (error) {
    console.error(
      "Practice group creation failed:",
      error
    );

    return {
      success: false,

      error:
        "Unable to confirm practice group creation. Refresh the page before retrying.",
    };
  }
}


// =========================================================
// UPDATE PRACTICE GROUP
// =========================================================

export async function updatePracticeGroup(
  teamId: string,

  input: UpdatePracticeGroupInput
): Promise<PracticeGroupActionResult> {

  // =======================================================
  // VALIDATE TEAM ID
  // =======================================================

  const parsedTeamId =
    practiceGroupTeamIdSchema.safeParse(
      teamId
    );

  if (!parsedTeamId.success) {
    return {
      success: false,

      error:
        "Invalid team ID.",
    };
  }


  // =======================================================
  // VALIDATE INPUT
  // =======================================================

  const parsed =
    updatePracticeGroupSchema.safeParse(
      input
    );

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid practice group configuration.",
    };
  }

  const values =
    parsed.data;


  // =======================================================
  // REQUIRE WORKSPACE
  // =======================================================

  const workspace =
    await requireSynQWorkspace();

  try {

    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    const permissionResult =
      await verifyPracticeGroupWorkspace(
        workspace,
        parsedTeamId.data
      );

    if (!permissionResult.success) {
      return permissionResult;
    }


    // =====================================================
    // VERIFY EXISTING GROUP
    // =====================================================

    const existingGroup =
      await getPracticeGroup(
        parsedTeamId.data,

        workspace.activeOrganization.id,

        values.practiceGroupId
      );

    if (!existingGroup) {
      return {
        success: false,

        error:
          "Practice group not found.",
      };
    }


    // =====================================================
    // VERIFY ASSIGNMENTS
    // =====================================================

    const assignmentResult =
      await verifyPracticeGroupAssignments(
        workspace,
        values
      );

    if (!assignmentResult.success) {
      return assignmentResult;
    }


    // =====================================================
    // UPDATE PRACTICE GROUP
    // =====================================================

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc(
          "update_practice_group",
          {
            p_practice_group_id:
              values.practiceGroupId,

            p_name:
              values.name,

            p_description:
              values.description,

            p_membership_type:
              values.membershipType,

            p_color:
              values.color,

            p_sort_order:
              values.sortOrder,

            p_position_ids:
              normalizePracticeGroupIds(
                values.positionIds
              ),

            p_team_athlete_ids:
              normalizePracticeGroupIds(
                values.teamAthleteIds
              ),
          }
        );

    if (error) {
      console.error(
        "Unable to update practice group:",
        error
      );

      return {
        success: false,

        error:
          getPracticeGroupMutationError(
            error,
            "Unable to update the practice group."
          ),
      };
    }

    if (data !== true) {
      return {
        success: false,

        error:
          "The practice group update could not be confirmed. Refresh the page before retrying.",
      };
    }


    // =====================================================
    // REVALIDATE
    // =====================================================

    revalidatePracticeGroupPages(
      values.practiceGroupId
    );

    return {
      success: true,
    };

  } catch (error) {
    console.error(
      "Practice group update failed:",
      error
    );

    return {
      success: false,

      error:
        "Unable to confirm the practice group update. Refresh the page before retrying.",
    };
  }
}


// =========================================================
// ACTIVATE OR DEACTIVATE PRACTICE GROUP
// =========================================================

export async function setPracticeGroupActive(
  teamId: string,

  practiceGroupId: string,

  isActive: boolean
): Promise<PracticeGroupActionResult> {

  // =======================================================
  // VALIDATE TEAM ID
  // =======================================================

  const parsedTeamId =
    practiceGroupTeamIdSchema.safeParse(
      teamId
    );

  if (!parsedTeamId.success) {
    return {
      success: false,

      error:
        "Invalid team ID.",
    };
  }


  // =======================================================
  // VALIDATE INPUT
  // =======================================================

  const parsed =
    setPracticeGroupActiveSchema.safeParse({
      practiceGroupId,
      isActive,
    });

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid practice group status.",
    };
  }

  const values =
    parsed.data;


  // =======================================================
  // REQUIRE WORKSPACE
  // =======================================================

  const workspace =
    await requireSynQWorkspace();

  try {

    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    const permissionResult =
      await verifyPracticeGroupWorkspace(
        workspace,
        parsedTeamId.data
      );

    if (!permissionResult.success) {
      return permissionResult;
    }


    // =====================================================
    // VERIFY EXISTING GROUP
    // =====================================================

    const existingGroup =
      await getPracticeGroup(
        parsedTeamId.data,

        workspace.activeOrganization.id,

        values.practiceGroupId
      );

    if (!existingGroup) {
      return {
        success: false,

        error:
          "Practice group not found.",
      };
    }


    // =====================================================
    // UPDATE ACTIVE STATUS
    // =====================================================

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc(
          "set_practice_group_active",
          {
            p_practice_group_id:
              values.practiceGroupId,

            p_is_active:
              values.isActive,
          }
        );

    if (error) {
      console.error(
        "Unable to change practice group status:",
        error
      );

      return {
        success: false,

        error:
          getPracticeGroupMutationError(
            error,
            values.isActive
              ? "Unable to activate the practice group."
              : "Unable to deactivate the practice group."
          ),
      };
    }

    if (data !== true) {
      return {
        success: false,

        error:
          "The practice group status change could not be confirmed. Refresh the page before retrying.",
      };
    }


    // =====================================================
    // REVALIDATE
    // =====================================================

    revalidatePracticeGroupPages(
      values.practiceGroupId
    );

    return {
      success: true,
    };

  } catch (error) {
    console.error(
      "Practice group status update failed:",
      error
    );

    return {
      success: false,

      error:
        "Unable to confirm the practice group status change. Refresh the page before retrying.",
    };
  }
}


// =========================================================
// DELETE PRACTICE GROUP
// =========================================================

export async function deletePracticeGroup(
  teamId: string,

  practiceGroupId: string
): Promise<PracticeGroupActionResult> {

  // =======================================================
  // VALIDATE TEAM ID
  // =======================================================

  const parsedTeamId =
    practiceGroupTeamIdSchema.safeParse(
      teamId
    );

  if (!parsedTeamId.success) {
    return {
      success: false,

      error:
        "Invalid team ID.",
    };
  }


  // =======================================================
  // VALIDATE INPUT
  // =======================================================

  const parsed =
    deletePracticeGroupSchema.safeParse({
      practiceGroupId,
    });

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid practice group ID.",
    };
  }

  const values =
    parsed.data;


  // =======================================================
  // REQUIRE WORKSPACE
  // =======================================================

  const workspace =
    await requireSynQWorkspace();

  try {

    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    const permissionResult =
      await verifyPracticeGroupWorkspace(
        workspace,
        parsedTeamId.data
      );

    if (!permissionResult.success) {
      return permissionResult;
    }


    // =====================================================
    // VERIFY EXISTING GROUP
    // =====================================================

    const existingGroup =
      await getPracticeGroup(
        parsedTeamId.data,

        workspace.activeOrganization.id,

        values.practiceGroupId
      );

    if (!existingGroup) {
      return {
        success: false,

        error:
          "Practice group not found.",
      };
    }


    // =====================================================
    // DELETE PRACTICE GROUP
    // =====================================================

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc(
          "delete_practice_group",
          {
            p_practice_group_id:
              values.practiceGroupId,
          }
        );

    if (error) {
      console.error(
        "Unable to delete practice group:",
        error
      );

      return {
        success: false,

        error:
          getPracticeGroupMutationError(
            error,
            "Unable to delete the practice group."
          ),
      };
    }

    if (data !== true) {
      return {
        success: false,

        error:
          "The practice group deletion could not be confirmed. Refresh the page before retrying.",
      };
    }


    // =====================================================
    // REVALIDATE
    // =====================================================

    revalidatePracticeGroupPages(
      values.practiceGroupId
    );

    return {
      success: true,
    };

  } catch (error) {
    console.error(
      "Practice group deletion failed:",
      error
    );

    return {
      success: false,

      error:
        "Unable to confirm the practice group deletion. Refresh the page before retrying.",
    };
  }
}