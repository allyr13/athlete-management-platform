"use server";

import {
  revalidatePath,
} from "next/cache";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  workingAcademicTermSchema,
} from "../../../lib/working-term-validation";

import {
  canManageTeamTermSettings,
} from "@repo/supabase/queries/team-term-settings";

import type {
  SetWorkingAcademicTermInput,
} from "@repo/supabase/types/team-term-settings";


// =========================================================
// ACTION RESULT
// =========================================================

export type SetWorkingAcademicTermResult =
  | {
      success: true;
      academicTermId: string | null;
    }
  | {
      success: false;
      error: string;
    };


// =========================================================
// DATABASE ERROR HANDLING
// =========================================================

function getWorkingTermError(
  message: string
): string {
  switch (message) {
    case "Authentication required":
      return (
        "Your session has expired. " +
        "Please sign in again."
      );

    case "Permission denied":
      return (
        "You do not have permission to " +
        "change this team's working academic term."
      );

    case "Team unavailable":
      return (
        "This team is no longer available."
      );

    case "Academic term unavailable":
      return (
        "This academic term is no longer available."
      );

    case "Archived academic terms cannot be selected":
      return (
        "Archived academic terms cannot be selected. " +
        "Restore this academic term before selecting it."
      );

    default:
      return (
        "Unable to update the working academic term. " +
        "Please try again."
      );
  }
}


// =========================================================
// REVALIDATE AFFECTED WORKSPACE PAGES
// =========================================================

function revalidateWorkingTermPages() {
  revalidatePath("/", "layout");
}


// =========================================================
// SELECT, CHANGE, OR CLEAR WORKING ACADEMIC TERM
// =========================================================

export async function setWorkingAcademicTerm(
  teamId: string,

  input: SetWorkingAcademicTermInput
): Promise<SetWorkingAcademicTermResult> {

  // =======================================================
  // VALIDATE INPUT
  // =======================================================

  const parsed =
    workingAcademicTermSchema.safeParse({
      teamId,

      academicTermId:
        input?.academicTermId,
    });

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid working academic term selection.",
    };
  }


  // =======================================================
  // RESOLVE AUTHENTICATED WORKSPACE
  // =======================================================

  const workspace =
    await requireSynQWorkspace();

  const {
    supabase,
    activeOrganization,
    activeTeam,
  } = workspace;


  // =======================================================
  // PREVENT CROSS-WORKSPACE REQUESTS
  // =======================================================

  if (activeTeam.id !== parsed.data.teamId) {
    return {
      success: false,

      error:
        "The selected team does not match " +
        "your active workspace. Refresh the page and try again.",
    };
  }


  try {

    // =====================================================
    // VERIFY MANAGEMENT PERMISSIONS
    // =====================================================

    const canManage =
      await canManageTeamTermSettings(
        activeTeam.id
      );

    if (!canManage) {
      return {
        success: false,

        error:
          "You do not have permission to " +
          "change this team's working academic term.",
      };
    }


    // =====================================================
    // RESOLVE REQUESTED ACADEMIC TERM
    // =====================================================

    const academicTermId =
      parsed.data.academicTermId;

    if (academicTermId !== null) {
      const {
        data: academicTerm,
        error: academicTermError,
      } = await supabase
        .schema("synq")
        .from("academic_terms")
        .select(
          "id, organization_id, is_archived"
        )
        .eq(
          "id",
          academicTermId
        )
        .eq(
          "organization_id",
          activeOrganization.id
        )
        .maybeSingle();

      if (academicTermError) {
        console.error(
          "Unable to verify academic term:",
          academicTermError
        );

        return {
          success: false,

          error:
            "Unable to verify the selected academic term.",
        };
      }

      if (!academicTerm) {
        return {
          success: false,

          error:
            "This academic term is no longer available.",
        };
      }

      if (academicTerm.is_archived) {
        return {
          success: false,

          error:
            "Archived academic terms cannot be selected.",
        };
      }
    }


    // =====================================================
    // EXECUTE SECURE DATABASE FUNCTION
    // =====================================================

    const {
      data,
      error,
    } = await supabase
      .schema("synq")
      .rpc(
        "set_team_academic_term",
        academicTermId === null
          ? {
              p_team_id: activeTeam.id,
            }
          : {
              p_team_id: activeTeam.id,

              p_academic_term_id:
                academicTermId,
            }
      );

    if (error) {
      console.error(
        "Unable to update working academic term:",
        error
      );

      return {
        success: false,

        error:
          getWorkingTermError(
            error.message
          ),
      };
    }

    if (data !== true) {
      return {
        success: false,

        error:
          "The working academic term could not be updated.",
      };
    }


    // =====================================================
    // REVALIDATE WORKSPACE
    // =====================================================

    revalidateWorkingTermPages();


    // =====================================================
    // RETURN SUCCESS
    // =====================================================

    return {
      success: true,

      academicTermId,
    };

  } catch (error) {
    console.error(
      "Unexpected working academic term error:",
      error
    );

    return {
      success: false,

      error:
        "An unexpected error occurred while " +
        "updating the working academic term.",
    };
  }
}


// =========================================================
// CLEAR WORKING ACADEMIC TERM
// =========================================================

export async function clearWorkingAcademicTerm(
  teamId: string
): Promise<SetWorkingAcademicTermResult> {
  return setWorkingAcademicTerm(
    teamId,
    {
      academicTermId: null,
    }
  );
}