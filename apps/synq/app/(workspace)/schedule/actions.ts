"use server";

import { revalidatePath } from "next/cache";

import {
  canManageScheduledEvents,
} from "@repo/supabase/queries/scheduled-events";

import type {
  CreateScheduledEventInput,
  UpdateScheduledEventInput,
} from "@repo/supabase/types/scheduled-events";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  createScheduledEventSchema,
  updateScheduledEventSchema,
  deleteScheduledEventSchema,
  scheduledEventTeamIdSchema,
} from "../../../lib/scheduled-event-validation";


// =========================================================
// ACTION RESULT TYPES
// =========================================================

export type ScheduledEventActionResult =
  | {
      success: true;
      scheduledEventId: string;
    }
  | {
      success: false;
      error: string;
    };


// =========================================================
// ERROR HANDLING
// =========================================================

function getScheduledEventActionError(
  error: {
    code?: string;
    message: string;
  }
): string {
  switch (error.code) {
    case "42501":
      return (
        "You do not have permission " +
        "to manage scheduled events."
      );

    case "P0002":
      return (
        "The scheduled event could not " +
        "be found."
      );

    case "22023":
      return error.message;

    case "23503":
      return (
        "One or more selected practice " +
        "groups are no longer available."
      );

    case "23514":
      return (
        "The event information does not " +
        "meet the scheduling requirements."
      );

    case "23502":
      return (
        "One or more required event " +
        "fields are missing."
      );

    default:
      console.error(
        "Scheduled event database error:",
        error
      );

      return (
        "Unable to save the scheduled event. " +
        "Please try again."
      );
  }
}


// =========================================================
// REVALIDATE SCHEDULE PAGES
// =========================================================

function revalidateSchedulePages(
  scheduledEventId?: string
): void {
  revalidatePath("/schedule");

  revalidatePath("/dashboard");

  revalidatePath("/availability");

  revalidatePath("/practice-groups");

  revalidatePath(
    "/practice-groups/[practiceGroupId]",
    "page"
  );

  revalidatePath(
    "/roster/[athleteId]",
    "page"
  );

  if (scheduledEventId) {
    revalidatePath(
      `/schedule/${scheduledEventId}`
    );
  }
}


// =========================================================
// VERIFY ACTIVE TEAM AND PERMISSIONS
// =========================================================

async function getScheduleManagementContext(
  teamId: string
) {
  const workspace =
    await requireSynQWorkspace();

  const {
    activeOrganization,
    activeTeam,
    supabase,
  } = workspace;

  if (activeTeam.id !== teamId) {
    return {
      success: false as const,

      error:
        "The selected team does not match " +
        "your active workspace.",
    };
  }

  const canManage =
    await canManageScheduledEvents(
      teamId
    );

  if (!canManage) {
    return {
      success: false as const,

      error:
        "You do not have permission " +
        "to manage this team's schedule.",
    };
  }

  return {
    success: true as const,

    organization: activeOrganization,
    team: activeTeam,
    supabase,
  };
}


// =========================================================
// CREATE SCHEDULED EVENT
// =========================================================

export async function createScheduledEvent(
  teamId: string,
  input: CreateScheduledEventInput
): Promise<ScheduledEventActionResult> {
  const teamResult =
    scheduledEventTeamIdSchema.safeParse(
      teamId
    );

  if (!teamResult.success) {
    return {
      success: false,
      error: "Invalid team.",
    };
  }

  const result =
    createScheduledEventSchema.safeParse(
      input
    );

  if (!result.success) {
    return {
      success: false,

      error:
        result.error.issues[0]?.message ??
        "Invalid scheduled event information.",
    };
  }

  const context =
    await getScheduleManagementContext(
      teamResult.data
    );

  if (!context.success) {
    return {
      success: false,
      error: context.error,
    };
  }

  const {
    organization,
    team,
    supabase,
  } = context;

  const values = result.data;

  const { data, error } = await supabase
    .schema("synq")
    .rpc("create_scheduled_event", {
      p_team_id: team.id,

      p_organization_id:
        organization.id,

      p_title: values.title,

      p_event_type:
        values.eventType,

      p_event_date:
        values.eventDate,

      p_start_time:
        values.startTime,

      p_end_time:
        values.endTime,

      p_practice_group_ids:
        values.practiceGroupIds,

      p_location:
        values.location || undefined,

      p_notes:
        values.notes || undefined,
    });

  if (error) {
    return {
      success: false,

      error:
        getScheduledEventActionError(
          error
        ),
    };
  }

  if (!data) {
    return {
      success: false,

      error:
        "The scheduled event could not " +
        "be created.",
    };
  }

  revalidateSchedulePages(data);

  return {
    success: true,

    scheduledEventId: data,
  };
}


// =========================================================
// UPDATE SCHEDULED EVENT
// =========================================================

export async function updateScheduledEvent(
  teamId: string,
  input: UpdateScheduledEventInput
): Promise<ScheduledEventActionResult> {
  const teamResult =
    scheduledEventTeamIdSchema.safeParse(
      teamId
    );

  if (!teamResult.success) {
    return {
      success: false,
      error: "Invalid team.",
    };
  }

  const result =
    updateScheduledEventSchema.safeParse(
      input
    );

  if (!result.success) {
    return {
      success: false,

      error:
        result.error.issues[0]?.message ??
        "Invalid scheduled event information.",
    };
  }

  const context =
    await getScheduleManagementContext(
      teamResult.data
    );

  if (!context.success) {
    return {
      success: false,
      error: context.error,
    };
  }

  const {
    team,
    supabase,
  } = context;

  const values = result.data;

  const { data, error } = await supabase
    .schema("synq")
    .rpc("update_scheduled_event", {
      p_team_id: team.id,

      p_scheduled_event_id:
        values.scheduledEventId,

      p_title:
        values.title,

      p_event_type:
        values.eventType,

      p_event_date:
        values.eventDate,

      p_start_time:
        values.startTime,

      p_end_time:
        values.endTime,

      p_practice_group_ids:
        values.practiceGroupIds,

      p_location:
        values.location || undefined,

      p_notes:
        values.notes || undefined,
    });

  if (error) {
    return {
      success: false,

      error:
        getScheduledEventActionError(
          error
        ),
    };
  }

  if (!data) {
    return {
      success: false,

      error:
        "The scheduled event could not " +
        "be updated.",
    };
  }

  revalidateSchedulePages(data);

  return {
    success: true,

    scheduledEventId: data,
  };
}


// =========================================================
// DELETE SCHEDULED EVENT
// =========================================================

export async function deleteScheduledEvent(
  teamId: string,
  scheduledEventId: string
): Promise<ScheduledEventActionResult> {
  const teamResult =
    scheduledEventTeamIdSchema.safeParse(
      teamId
    );

  if (!teamResult.success) {
    return {
      success: false,
      error: "Invalid team.",
    };
  }

  const result =
    deleteScheduledEventSchema.safeParse({
      scheduledEventId,
    });

  if (!result.success) {
    return {
      success: false,
      error: "Invalid scheduled event.",
    };
  }

  const context =
    await getScheduleManagementContext(
      teamResult.data
    );

  if (!context.success) {
    return {
      success: false,
      error: context.error,
    };
  }

  const {
    team,
    supabase,
  } = context;

  const { data, error } = await supabase
    .schema("synq")
    .rpc("delete_scheduled_event", {
      p_team_id: team.id,

      p_scheduled_event_id:
        result.data.scheduledEventId,
    });

  if (error) {
    return {
      success: false,

      error:
        getScheduledEventActionError(
          error
        ),
    };
  }

  if (!data) {
    return {
      success: false,

      error:
        "The scheduled event could not " +
        "be deleted.",
    };
  }

  revalidateSchedulePages(data);

  return {
    success: true,

    scheduledEventId: data,
  };
}