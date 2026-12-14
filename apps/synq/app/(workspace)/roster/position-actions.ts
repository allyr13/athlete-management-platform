"use server";

import { revalidatePath } from "next/cache";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  positionAssignmentSchema,
  canModifyAthletePositions,
  type PositionAssignmentInput,
} from "../../../lib/position-validation";

// =========================================================
// RESULT TYPES
// =========================================================

export type UpdateAthletePositionsResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

// =========================================================
// DATABASE ERROR HANDLING
// =========================================================

function getPositionError(
  message: string
): string {
  const knownErrors: Record<string, string> = {
    "Authentication required":
      "Please sign in again.",

    "Permission denied":
      "You do not have permission to manage athlete positions.",

    "Athlete unavailable":
      "This athlete is unavailable.",

    "Cannot modify positions for a former athlete":
      "Reactivate this athlete before modifying their positions.",

    "Athlete record is inactive":
      "This athlete's organization-level record is inactive.",

    "Position selection is required":
      "A position selection is required.",

    "Invalid position identifier":
      "One or more position identifiers are invalid.",

    "Duplicate position selection":
      "Duplicate positions are not allowed.",

    "Select a primary position":
      "Select a primary position.",

    "Primary position must be selected":
      "The primary position must be one of the selected positions.",

    "One or more positions are unavailable for this sport":
      "One or more selected positions are unavailable for this sport.",
  };

  return (
    knownErrors[message] ??
    "Unable to update athlete positions. Please try again."
  );
}

// =========================================================
// UPDATE ATHLETE POSITIONS
// =========================================================

export async function updateAthletePositions(
  teamId: string,
  input: PositionAssignmentInput
): Promise<UpdateAthletePositionsResult> {
  const {
    supabase,
    activeTeam,
    permissions,
  } = await requireSynQWorkspace();

  // =======================================================
  // 1. VERIFY COACHING PERMISSIONS
  // =======================================================

  if (!permissions.canCoach) {
    return {
      success: false,
      error:
        "You do not have permission to manage athlete positions.",
    };
  }

  // =======================================================
  // 2. VERIFY ACTIVE TEAM
  // =======================================================

  if (teamId !== activeTeam.id) {
    return {
      success: false,
      error:
        "Your active team has changed. Refresh the page and try again.",
    };
  }

  // =======================================================
  // 3. VALIDATE INPUT
  // =======================================================

  const validation =
    positionAssignmentSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ??
        "Invalid position selection.",
    };
  }

  const {
    teamAthleteId,
    positionIds,
    primaryPositionId,
  } = validation.data;

  // =======================================================
  // 4. VERIFY ATHLETE MEMBERSHIP
  // =======================================================

  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("team_athletes")
    .select(`
      id,
      team_id,
      sport_id,
      roster_status,
      athlete:athletes!inner (
        is_active
      )
    `)
    .eq("id", teamAthleteId)
    .eq("team_id", activeTeam.id)
    .maybeSingle();

  if (membershipError || !membership) {
    return {
      success: false,
      error:
        "This athlete is unavailable in your current team.",
    };
  }

  // =======================================================
  // 5. VERIFY SPORT CONSISTENCY
  // =======================================================

  if (
    membership.sport_id !== activeTeam.sport_id
  ) {
    return {
      success: false,
      error:
        "The athlete's sport does not match the active team.",
    };
  }

  // =======================================================
  // 6. VERIFY ROSTER ELIGIBILITY
  // =======================================================

  if (
    !canModifyAthletePositions(
      membership.roster_status,
      membership.athlete.is_active
    )
  ) {
    return {
      success: false,
      error:
        "Positions can only be modified for eligible current roster athletes.",
    };
  }

  // =======================================================
  // 7. VERIFY SELECTED POSITIONS
  // =======================================================

  if (positionIds.length > 0) {
    const {
      data: validPositions,
      error: positionError,
    } = await supabase
      .from("positions")
      .select("id")
      .eq("sport_id", membership.sport_id)
      .eq("is_active", true)
      .in("id", positionIds);

    if (positionError) {
      return {
        success: false,
        error:
          "Unable to verify the selected positions.",
      };
    }

    if (
      !validPositions ||
      validPositions.length !== positionIds.length
    ) {
      return {
        success: false,
        error:
          "One or more selected positions are unavailable for this sport.",
      };
    }
  }

  // =======================================================
  // 8. EXECUTE ATOMIC DATABASE UPDATE
  // =======================================================

  const { data, error } = await supabase.rpc(
    "set_athlete_positions",
    {
      p_team_athlete_id: membership.id,

      p_position_ids: positionIds,

      ...(primaryPositionId !== null
        ? {
            p_primary_position_id:
              primaryPositionId,
          }
        : {}),
    }
  );

  if (error) {
    return {
      success: false,
      error: getPositionError(error.message),
    };
  }

  if (data !== true) {
    return {
      success: false,
      error:
        "The position update could not be confirmed.",
    };
  }

  // =======================================================
  // 9. REVALIDATE APPLICATION PAGES
  // =======================================================

  revalidatePath("/roster");

  revalidatePath(
    `/roster/${membership.id}`
  );

  revalidatePath("/dashboard");

  return {
    success: true,
  };
}