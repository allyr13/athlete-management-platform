"use server";

import { revalidatePath } from "next/cache";

import {
  isRosterStatus,
  type CreateAthleteInput,
  type UpdateAthleteInput,
  type RosterStatus,
} from "@repo/supabase/types/athletes";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  athleteInputSchema,
} from "../../../lib/athlete-validation";

export type CreateAthleteResult =
  | {
      success: true;
      teamAthleteId: string;
    }
  | {
      success: false;
      error: string;
    };

export type UpdateAthleteResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

export type UpdateRosterStatusResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// =========================================================
// DATABASE ERROR HANDLING
// =========================================================

function getAthleteError(
  message: string,
  fallback: string
): string {
  const knownErrors: Record<string, string> = {
    "Authentication required":
      "Please sign in again.",

    "Permission denied":
      "You do not have permission to modify athletes.",

    "Team unavailable":
      "The selected team is unavailable.",

    "Invalid first name":
      "Enter a valid first name.",

    "Invalid last name":
      "Enter a valid last name.",

    "Invalid preferred name":
      "Enter a valid preferred name.",

    "Invalid email address":
      "Enter a valid email address.",

    "Invalid jersey number":
      "Enter a valid jersey number.",

    "Invalid roster status":
      "Select a valid roster status.",

    "Shared athlete information requires additional permissions":
      "You do not have permission to modify this athlete's shared personal information.",
  };

  return knownErrors[message] ?? fallback;
}

// =========================================================
// CREATE ATHLETE
// =========================================================

export async function createRosterAthlete(
  teamId: string,
  input: CreateAthleteInput
): Promise<CreateAthleteResult> {
  const {
    supabase,
    activeTeam,
    permissions,
  } = await requireSynQWorkspace();

  if (!permissions.canCoach) {
    return {
      success: false,
      error:
        "You do not have permission to add athletes.",
    };
  }

  if (teamId !== activeTeam.id) {
    return {
      success: false,
      error:
        "Your active team has changed. Refresh the page and try again.",
    };
  }

  const validation =
    athleteInputSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ??
        "Invalid athlete information.",
    };
  }

  const values = validation.data;

  const { data, error } = await supabase.rpc(
    "create_athlete",
    {
      p_team_id: activeTeam.id,
      p_first_name: values.firstName,
      p_last_name: values.lastName,

      ...(values.preferredName
        ? {
            p_preferred_name:
              values.preferredName,
          }
        : {}),

      ...(values.email
        ? {
            p_email: values.email,
          }
        : {}),

      ...(values.jerseyNumber
        ? {
            p_jersey_number:
              values.jerseyNumber,
          }
        : {}),
    }
  );

  if (error) {
    return {
      success: false,
      error: getAthleteError(
        error.message,
        "Unable to add athlete. Please try again."
      ),
    };
  }

  if (!data) {
    return {
      success: false,
      error:
        "The athlete creation result could not be confirmed. Refresh the roster before retrying.",
    };
  }

  revalidatePath("/roster");
  revalidatePath("/dashboard");

  return {
    success: true,
    teamAthleteId: data,
  };
}

// =========================================================
// UPDATE ATHLETE
// =========================================================

export async function updateRosterAthlete(
  teamId: string,
  input: UpdateAthleteInput
): Promise<UpdateAthleteResult> {
  const {
    supabase,
    activeTeam,
    permissions,
  } = await requireSynQWorkspace();

  if (!permissions.canCoach) {
    return {
      success: false,
      error:
        "You do not have permission to edit athletes.",
    };
  }

  if (teamId !== activeTeam.id) {
    return {
      success: false,
      error:
        "Your active team has changed. Refresh the page and try again.",
    };
  }

  if (
    !input ||
    typeof input.teamAthleteId !== "string" ||
    !UUID_PATTERN.test(input.teamAthleteId)
  ) {
    return {
      success: false,
      error: "Invalid athlete identifier.",
    };
  }

  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("team_athletes")
    .select(`
      id,
      athlete_id,
      athlete:athletes!inner (
        first_name,
        last_name,
        preferred_name,
        email
      )
    `)
    .eq("id", input.teamAthleteId)
    .eq("team_id", activeTeam.id)
    .maybeSingle();

  if (membershipError || !membership) {
    return {
      success: false,
      error:
        "This athlete is unavailable in your current team.",
    };
  }

  const {
    data: canEditIdentity,
    error: permissionError,
  } = await supabase.rpc(
    "can_edit_athlete_identity",
    {
      p_athlete_id: membership.athlete_id,
    }
  );

  if (permissionError) {
    return {
      success: false,
      error:
        "Unable to verify athlete editing permissions.",
    };
  }

  const submittedValues =
    canEditIdentity === true
      ? input
      : {
          firstName:
            membership.athlete.first_name,

          lastName:
            membership.athlete.last_name,

          preferredName:
            membership.athlete.preferred_name ?? "",

          email:
            membership.athlete.email ?? "",

          jerseyNumber:
            input.jerseyNumber,
        };

  const validation =
    athleteInputSchema.safeParse(submittedValues);

  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ??
        "Invalid athlete information.",
    };
  }

  const values = validation.data;

  const { data, error } = await supabase.rpc(
    "update_roster_athlete",
    {
      p_team_athlete_id: membership.id,
      p_first_name: values.firstName,
      p_last_name: values.lastName,
      p_preferred_name: values.preferredName,
      p_email: values.email,
      p_jersey_number: values.jerseyNumber,
    }
  );

  if (error) {
    return {
      success: false,
      error: getAthleteError(
        error.message,
        "Unable to update athlete. Please try again."
      ),
    };
  }

  if (data !== true) {
    return {
      success: false,
      error:
        "The athlete update could not be confirmed.",
    };
  }

  revalidatePath("/roster");
  revalidatePath(`/roster/${membership.id}`);
  revalidatePath("/dashboard");

  return {
    success: true,
  };
}

// =========================================================
// UPDATE ROSTER STATUS
// =========================================================

export async function updateRosterStatus(
  teamId: string,
  teamAthleteId: string,
  rosterStatus: RosterStatus
): Promise<UpdateRosterStatusResult> {
  const {
    supabase,
    activeTeam,
    permissions,
  } = await requireSynQWorkspace();

  // Verify coaching permissions.

  if (!permissions.canCoach) {
    return {
      success: false,
      error:
        "You do not have permission to change roster statuses.",
    };
  }

  // Verify active workspace.

  if (teamId !== activeTeam.id) {
    return {
      success: false,
      error:
        "Your active team has changed. Refresh the page and try again.",
    };
  }

  // Validate athlete identifier.

  if (
    typeof teamAthleteId !== "string" ||
    !UUID_PATTERN.test(teamAthleteId)
  ) {
    return {
      success: false,
      error: "Invalid athlete identifier.",
    };
  }

  // Validate requested status.

  if (
    typeof rosterStatus !== "string" ||
    !isRosterStatus(rosterStatus)
  ) {
    return {
      success: false,
      error: "Select a valid roster status.",
    };
  }

  // Verify athlete belongs to active team.

  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("team_athletes")
    .select("id, roster_status")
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

  // Avoid unnecessary updates.

  if (membership.roster_status === rosterStatus) {
    return {
      success: true,
    };
  }

  // Execute authorized database operation.

  const { data, error } = await supabase.rpc(
    "update_roster_status",
    {
      p_team_athlete_id: membership.id,
      p_roster_status: rosterStatus,
    }
  );

  if (error) {
    return {
      success: false,
      error: getAthleteError(
        error.message,
        "Unable to update roster status. Please try again."
      ),
    };
  }

  if (data !== true) {
    return {
      success: false,
      error:
        "The roster status update could not be confirmed.",
    };
  }

  revalidatePath("/roster");
  revalidatePath(`/roster/${membership.id}`);
  revalidatePath("/dashboard");

  return {
    success: true,
  };
}