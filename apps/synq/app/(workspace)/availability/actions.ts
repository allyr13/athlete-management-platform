"use server";

import {
  revalidatePath,
} from "next/cache";

import {
  getRosterAthlete,
} from "@repo/supabase/queries/athletes";

import {
  getAthleteAvailabilityRule,
  canManageAthleteAvailability,
} from "@repo/supabase/queries/athlete-availability";

import type {
  CreateAthleteAvailabilityInput,
  UpdateAthleteAvailabilityInput,
} from "@repo/supabase/types/athlete-availability";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  availabilityTeamIdSchema,
  createAthleteAvailabilitySchema,
  updateAthleteAvailabilitySchema,
  setAthleteAvailabilityActiveSchema,
  deleteAthleteAvailabilitySchema,
} from "../../../lib/athlete-availability-validation";


// =========================================================
// RESULT TYPES
// =========================================================

export type CreateAthleteAvailabilityResult =

  | {
      success: true;
      availabilityIds: string[];
    }

  | {
      success: false;
      error: string;
    };


export type UpdateAthleteAvailabilityResult =

  | {
      success: true;
    }

  | {
      success: false;
      error: string;
    };


export type SetAthleteAvailabilityActiveResult =

  | {
      success: true;
    }

  | {
      success: false;
      error: string;
    };


export type DeleteAthleteAvailabilityResult =

  | {
      success: true;
    }

  | {
      success: false;
      error: string;
    };


// =========================================================
// ERROR HANDLING
// =========================================================

function getAvailabilityError(
  error: unknown
): string {

  let message = "";

  if (error instanceof Error) {

    message = error.message;

  } else if (

    typeof error === "object" &&

    error !== null &&

    "message" in error &&

    typeof error.message === "string"

  ) {

    message = error.message;

  }


  const normalized =
    message.toLowerCase();


  // AUTHENTICATION

  if (
    normalized.includes(
      "authentication required"
    )
  ) {

    return "Your session has expired. Please sign in again.";

  }


  // PERMISSIONS

  if (
    normalized.includes(
      "permission denied"
    ) ||

    normalized.includes(
      "access denied"
    ) ||

    normalized.includes(
      "row-level security"
    )
  ) {

    return "You do not have permission to manage this availability record.";

  }


  // MISSING ATHLETE

  if (
    normalized.includes(
      "athlete not found"
    )
  ) {

    return "The selected athlete could not be found.";

  }


  // HISTORICAL ATHLETE

  if (
    normalized.includes(
      "current roster athletes"
    )
  ) {

    return "Availability can only be created for current roster athletes.";

  }


  // MISSING RULE

  if (
    normalized.includes(
      "availability rule not found"
    )
  ) {

    return "The availability rule no longer exists.";

  }


  // TITLE

  if (
    normalized.includes(
      "availability title"
    )
  ) {

    return "Enter a title between 1 and 150 characters.";

  }


  // DESCRIPTION

  if (
    normalized.includes(
      "availability description"
    )
  ) {

    return "Description cannot exceed 2000 characters.";

  }


  // INVALID RECURRENCE

  if (
    normalized.includes(
      "invalid availability recurrence"
    )
  ) {

    return "Select a valid recurrence type.";

  }


  // INVALID AVAILABILITY TYPE

  if (
    normalized.includes(
      "invalid availability type"
    )
  ) {

    return "Select a valid availability type.";

  }


  // EFFECTIVE DATES

  if (
    normalized.includes(
      "invalid availability effective dates"
    )
  ) {

    return "Enter a valid effective date range.";

  }


  // ONE-TIME RULE

  if (
    normalized.includes(
      "single date"
    )
  ) {

    return "One-time availability must occur on a single date.";

  }


  // WEEKDAY OCCURRENCE

  if (
    normalized.includes(
      "does not occur"
    )
  ) {

    return "A selected weekday does not occur within the effective date range.";

  }


  // WEEKDAY VALIDATION

  if (
    normalized.includes(
      "weekday"
    )
  ) {

    return "Select valid weekdays for the recurrence type.";

  }


  // ALL-DAY VALIDATION

  if (
    normalized.includes(
      "all-day"
    )
  ) {

    return "All-day availability cannot contain start or end times.";

  }


  // TIME VALIDATION

  if (
    normalized.includes(
      "end time must be after"
    )
  ) {

    return "End time must be after the start time.";

  }


  // PRIORITY

  if (
    normalized.includes(
      "availability priority"
    )
  ) {

    return "Priority must be between 1 and 5.";

  }


  // ACTIVE STATUS

  if (
    normalized.includes(
      "active status"
    )
  ) {

    return "Select a valid availability status.";

  }


  // UNKNOWN ERROR

  return "Unable to complete the availability operation. Refresh the page before trying again.";

}


// =========================================================
// VALIDATE MANAGEMENT WORKSPACE
// =========================================================

async function getAvailabilityManagementWorkspace(
  teamId: string,

  workspace: Awaited<
    ReturnType<
      typeof requireSynQWorkspace
    >
  >
) {

  const parsedTeamId =
    availabilityTeamIdSchema.safeParse(
      teamId
    );

  if (!parsedTeamId.success) {

    return {
      success: false as const,

      error:
        "Invalid team identifier.",
    };

  }


  // ACTIVE TEAM PROTECTION

  if (
    workspace.activeTeam.id !==
      parsedTeamId.data
  ) {

    return {
      success: false as const,

      error:
        "The active team has changed. Refresh the page and try again.",
    };

  }


  // PRODUCT ACCESS

  if (!workspace.permissions.canAccess) {

    return {
      success: false as const,

      error:
        "You do not have access to this team.",
    };

  }


  // MANAGEMENT PERMISSION

  const canManage =
    await canManageAthleteAvailability(
      workspace.activeTeam.id
    );

  if (!canManage) {

    return {
      success: false as const,

      error:
        "You do not have permission to manage athlete availability.",
    };

  }


  return {
    success: true as const,

    workspace,
  };

}


// =========================================================
// REVALIDATE AFFECTED PAGES
// =========================================================

function revalidateAvailabilityPages(
  teamAthleteId: string
): void {

  revalidatePath(
    "/availability"
  );

  revalidatePath(
    `/availability/${teamAthleteId}`
  );

  revalidatePath(
    "/roster"
  );

  revalidatePath(
    `/roster/${teamAthleteId}`
  );

  revalidatePath(
    "/class-schedules"
  );

  revalidatePath(
    `/class-schedules/${teamAthleteId}`
  );

  revalidatePath(
    "/dashboard"
  );

  revalidatePath(
    "/schedule"
  );

}


// =========================================================
// CREATE ATHLETE AVAILABILITY
// =========================================================

export async function createAthleteAvailability(

  teamId: string,

  input: CreateAthleteAvailabilityInput

): Promise<CreateAthleteAvailabilityResult> {

  // VALIDATE INPUT

  const parsed =
    createAthleteAvailabilitySchema.safeParse(
      input
    );

  if (!parsed.success) {

    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid availability information.",
    };

  }


  // LOAD WORKSPACE
  // Outside try/catch to preserve Next.js redirects.

  const workspace =
    await requireSynQWorkspace();


  try {

    // VERIFY WORKSPACE

    const management =
      await getAvailabilityManagementWorkspace(
        teamId,
        workspace
      );

    if (!management.success) {
      return management;
    }


    const {
      activeTeam,
      activeOrganization,
      supabase,
    } = management.workspace;

    const values =
      parsed.data;


    // VERIFY ATHLETE OWNERSHIP

    const athlete =
      await getRosterAthlete(
        activeTeam.id,
        values.teamAthleteId
      );

    if (

      !athlete ||

      athlete.organizationId !==
        activeOrganization.id

    ) {

      return {
        success: false,

        error:
          "The selected athlete could not be found.",
      };

    }


    // VERIFY CURRENT ROSTER STATUS

    const isCurrentRosterAthlete =

      athlete.isAthleteActive &&

      (
        athlete.rosterStatus === "active" ||

        athlete.rosterStatus === "inactive" ||

        athlete.rosterStatus === "redshirt"
      );

    if (!isCurrentRosterAthlete) {

      return {
        success: false,

        error:
          "Availability can only be created for current roster athletes.",
      };

    }


    // EXECUTE SECURE RPC

    const {
      data,
      error,
    } = await supabase

      .schema("synq")

      .rpc(
        "create_athlete_availability",
        {

          p_team_athlete_id:
            values.teamAthleteId,

          p_title:
            values.title,

          p_description:
            values.description,

          p_availability_type:
            values.availabilityType,

          p_recurrence_type:
            values.recurrenceType,

          p_days_of_week:
            values.daysOfWeek,

          p_is_all_day:
            values.isAllDay,

          p_start_time:
            values.startTime!,

          p_end_time:
            values.endTime!,

          p_effective_start_date:
            values.effectiveStartDate,

          p_effective_end_date:
            values.effectiveEndDate,

          p_priority:

            values.availabilityType ===
              "unavailable"

              ? 3

              : values.priority,

        }
      );


    if (error) {

      return {
        success: false,

        error:
          getAvailabilityError(error),
      };

    }


    // VERIFY RPC RESULT

    const expectedCount =

      values.recurrenceType === "weekly"

        ? values.daysOfWeek.length

        : 1;

    if (

      !Array.isArray(data) ||

      data.length !== expectedCount ||

      !data.every(
        (id) => typeof id === "string"
      )

    ) {

      return {
        success: false,

        error:
          "The database returned an unexpected result. Refresh the page before retrying.",
      };

    }


    // REFRESH APPLICATION DATA

    revalidateAvailabilityPages(
      values.teamAthleteId
    );


    return {
      success: true,

      availabilityIds:
        data,
    };

  } catch (error) {

    return {
      success: false,

      error:
        getAvailabilityError(error),
    };

  }

}


// =========================================================
// UPDATE ATHLETE AVAILABILITY
// =========================================================

export async function updateAthleteAvailability(

  teamId: string,

  input: UpdateAthleteAvailabilityInput

): Promise<UpdateAthleteAvailabilityResult> {

  const parsed =
    updateAthleteAvailabilitySchema.safeParse(
      input
    );

  if (!parsed.success) {

    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid availability information.",
    };

  }


  const workspace =
    await requireSynQWorkspace();


  try {

    const management =
      await getAvailabilityManagementWorkspace(
        teamId,
        workspace
      );

    if (!management.success) {
      return management;
    }


    const {
      activeTeam,
      activeOrganization,
      supabase,
    } = management.workspace;

    const values =
      parsed.data;


    // VERIFY RULE OWNERSHIP

    const availability =
      await getAthleteAvailabilityRule(

        activeTeam.id,

        activeOrganization.id,

        values.availabilityId

      );

    if (!availability) {

      return {
        success: false,

        error:
          "The availability rule could not be found.",
      };

    }


    // EXECUTE SECURE RPC

    const {
      data,
      error,
    } = await supabase

      .schema("synq")

      .rpc(
        "update_athlete_availability",
        {

          p_availability_id:
            values.availabilityId,

          p_title:
            values.title,

          p_description:
            values.description,

          p_availability_type:
            values.availabilityType,

          p_recurrence_type:
            values.recurrenceType,

          p_day_of_week:
            values.dayOfWeek!,

          p_is_all_day:
            values.isAllDay,

          p_start_time:
            values.startTime!,

          p_end_time:
            values.endTime!,

          p_effective_start_date:
            values.effectiveStartDate,

          p_effective_end_date:
            values.effectiveEndDate,

          p_priority:

            values.availabilityType ===
              "unavailable"

              ? 3

              : values.priority,

        }
      );


    if (error) {

      return {
        success: false,

        error:
          getAvailabilityError(error),
      };

    }


    if (data !== true) {

      return {
        success: false,

        error:
          "Unable to confirm the availability update. Refresh the page before retrying.",
      };

    }


    revalidateAvailabilityPages(
      availability.teamAthleteId
    );


    return {
      success: true,
    };

  } catch (error) {

    return {
      success: false,

      error:
        getAvailabilityError(error),
    };

  }

}


// =========================================================
// ACTIVATE OR DEACTIVATE AVAILABILITY
// =========================================================

export async function setAthleteAvailabilityActive(

  teamId: string,

  availabilityId: string,

  isActive: boolean

): Promise<SetAthleteAvailabilityActiveResult> {

  const parsed =
    setAthleteAvailabilityActiveSchema.safeParse({

      availabilityId,

      isActive,

    });

  if (!parsed.success) {

    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid availability status.",
    };

  }


  const workspace =
    await requireSynQWorkspace();


  try {

    const management =
      await getAvailabilityManagementWorkspace(
        teamId,
        workspace
      );

    if (!management.success) {
      return management;
    }


    const {
      activeTeam,
      activeOrganization,
      supabase,
    } = management.workspace;

    const values =
      parsed.data;


    // VERIFY RULE OWNERSHIP

    const availability =
      await getAthleteAvailabilityRule(

        activeTeam.id,

        activeOrganization.id,

        values.availabilityId

      );

    if (!availability) {

      return {
        success: false,

        error:
          "The availability rule could not be found.",
      };

    }


    // EXECUTE SECURE RPC

    const {
      data,
      error,
    } = await supabase

      .schema("synq")

      .rpc(
        "set_athlete_availability_active",
        {

          p_availability_id:
            values.availabilityId,

          p_is_active:
            values.isActive,

        }
      );


    if (error) {

      return {
        success: false,

        error:
          getAvailabilityError(error),
      };

    }


    if (data !== true) {

      return {
        success: false,

        error:
          "Unable to confirm the availability status change. Refresh the page before retrying.",
      };

    }


    revalidateAvailabilityPages(
      availability.teamAthleteId
    );


    return {
      success: true,
    };

  } catch (error) {

    return {
      success: false,

      error:
        getAvailabilityError(error),
    };

  }

}


// =========================================================
// DELETE ATHLETE AVAILABILITY
// =========================================================

export async function deleteAthleteAvailability(

  teamId: string,

  availabilityId: string

): Promise<DeleteAthleteAvailabilityResult> {

  const parsed =
    deleteAthleteAvailabilitySchema.safeParse({

      availabilityId,

    });

  if (!parsed.success) {

    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid availability identifier.",
    };

  }


  const workspace =
    await requireSynQWorkspace();


  try {

    const management =
      await getAvailabilityManagementWorkspace(
        teamId,
        workspace
      );

    if (!management.success) {
      return management;
    }


    const {
      activeTeam,
      activeOrganization,
      supabase,
    } = management.workspace;


    // VERIFY RULE OWNERSHIP

    const availability =
      await getAthleteAvailabilityRule(

        activeTeam.id,

        activeOrganization.id,

        parsed.data.availabilityId

      );

    if (!availability) {

      return {
        success: false,

        error:
          "The availability rule could not be found.",
      };

    }


    // EXECUTE SECURE RPC

    const {
      data,
      error,
    } = await supabase

      .schema("synq")

      .rpc(
        "delete_athlete_availability",
        {

          p_availability_id:
            parsed.data.availabilityId,

        }
      );


    if (error) {

      return {
        success: false,

        error:
          getAvailabilityError(error),
      };

    }


    if (data !== true) {

      return {
        success: false,

        error:
          "Unable to confirm the availability deletion. Refresh the page before retrying.",
      };

    }


    revalidateAvailabilityPages(
      availability.teamAthleteId
    );


    return {
      success: true,
    };

  } catch (error) {

    return {
      success: false,

      error:
        getAvailabilityError(error),
    };

  }

}