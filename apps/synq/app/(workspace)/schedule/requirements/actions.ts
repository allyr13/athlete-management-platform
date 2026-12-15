
"use server";

import { revalidatePath } from "next/cache";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  canManageSchedulingRequirements,
} from "@repo/supabase/queries/scheduling-requirements";

import type {
  CreateSchedulingRequirementInput,
  UpdateSchedulingRequirementInput,
} from "@repo/supabase/types/scheduling-requirements";

import {
  createSchedulingRequirementSchema,
  updateSchedulingRequirementSchema,
  setSchedulingRequirementStatusSchema,
  deleteSchedulingRequirementSchema,
  schedulingRequirementTeamIdSchema,
  getSchedulingRequirementValidationError,
} from "@/lib/scheduling-requirement-validation";

import {
  requireSynQWorkspace,
} from "@/lib/workspace";



export type SchedulingRequirementActionResult =
  | {
      success: true;
      schedulingRequirementId: string;
    }
  | {
      success: false;
      error: string;
    };


// =========================================================
// TEMPORARY RPC TYPES
// =========================================================

type SchedulingRequirementRpcArgs = {
  p_team_id: string;
  p_name: string;
  p_event_type: string;
  p_duration_minutes: number;
  p_sessions_per_week: number;
  p_allowed_days: number[];
  p_earliest_start_time: string;
  p_latest_end_time: string;
  p_practice_group_ids: string[];
  p_description?: string;
  p_location?: string;
  p_notes?: string;
  p_preferred_days: number[];
  p_priority: number;
  p_max_sessions_per_day: number;
  p_min_days_between_sessions: number;
  p_sort_order: number;
  p_is_active: boolean;
};

type SchedulingRequirementRpcDatabase = {
  synq: {
    Tables: {};
    Views: {};
    Functions: {
      create_scheduling_requirement: {
        Args: SchedulingRequirementRpcArgs & {
          p_organization_id: string;
        };
        Returns: string;
      };

      update_scheduling_requirement: {
        Args: SchedulingRequirementRpcArgs & {
          p_scheduling_requirement_id: string;
        };
        Returns: string;
      };

      set_scheduling_requirement_status: {
        Args: {
          p_team_id: string;
          p_scheduling_requirement_id: string;
          p_is_active: boolean;
        };
        Returns: string;
      };

      delete_scheduling_requirement: {
        Args: {
          p_team_id: string;
          p_scheduling_requirement_id: string;
        };
        Returns: string;
      };
    };
    Enums: {};
    CompositeTypes: {};
  };
};


// =========================================================
// AUTHORIZED WORKSPACE
// =========================================================

async function getAuthorizedWorkspace(
  teamId: string
) {
  const workspace =
    await requireSynQWorkspace();

  if (workspace.activeTeam.id !== teamId) {
    return null;
  }

  const canManage =
    await canManageSchedulingRequirements(
      teamId
    );

  if (!canManage) {
    return null;
  }

  const supabase = (
    workspace.supabase as unknown as SupabaseClient<
      SchedulingRequirementRpcDatabase,
      "synq"
    >
  ).schema("synq");

  return {
    workspace,
    supabase,
  };
}


// =========================================================
// NORMALIZE RPC ARGUMENTS
// =========================================================

function getRequirementRpcArgs(
  teamId: string,
  values: CreateSchedulingRequirementInput
): SchedulingRequirementRpcArgs {
  return {
    p_team_id: teamId,

    p_name: values.name,

    p_event_type: values.eventType,

    p_description:
      values.description || undefined,

    p_location:
      values.location || undefined,

    p_notes:
      values.notes || undefined,

    p_duration_minutes:
      values.durationMinutes,

    p_sessions_per_week:
      values.sessionsPerWeek,

    p_allowed_days:
      values.allowedDays,

    p_preferred_days:
      values.preferredDays,

    p_earliest_start_time:
      values.earliestStartTime,

    p_latest_end_time:
      values.latestEndTime,

    p_priority:
      values.priority,

    p_max_sessions_per_day:
      values.maxSessionsPerDay,

    p_min_days_between_sessions:
      values.minDaysBetweenSessions,

    p_practice_group_ids:
      values.practiceGroupIds,

    p_sort_order:
      values.sortOrder,

    p_is_active:
      values.isActive,
  };
}


// =========================================================
// REVALIDATE SCHEDULING PAGES
// =========================================================

function revalidateSchedulingRequirementPages(
  schedulingRequirementId: string
) {
  revalidatePath("/schedule");

  revalidatePath("/schedule/requirements");

  revalidatePath(
    `/schedule/requirements/${schedulingRequirementId}`
  );

  revalidatePath("/dashboard");

  revalidatePath("/practice-groups");
}


// =========================================================
// CREATE SCHEDULING REQUIREMENT
// =========================================================

export async function createSchedulingRequirement(
  teamId: string,
  input: CreateSchedulingRequirementInput
): Promise<SchedulingRequirementActionResult> {
  const teamValidation =
    schedulingRequirementTeamIdSchema.safeParse(
      teamId
    );

  if (!teamValidation.success) {
    return {
      success: false,
      error: "Invalid team ID.",
    };
  }

  const validation =
    createSchedulingRequirementSchema.safeParse(
      input
    );

  if (!validation.success) {
    return {
      success: false,
      error:
        getSchedulingRequirementValidationError(
          validation.error
        ),
    };
  }

  const context =
    await getAuthorizedWorkspace(teamId);

  if (!context) {
    return {
      success: false,
      error:
        "You do not have permission to create scheduling requirements.",
    };
  }

  const { workspace, supabase } = context;

  const { data, error } = await supabase.rpc(
    "create_scheduling_requirement",
    {
      ...getRequirementRpcArgs(
        teamId,
        validation.data
      ),

      p_organization_id:
        workspace.activeOrganization.id,
    }
  );

  if (error || !data) {
    console.error(
      "Create scheduling requirement failed:",
      error
    );

    return {
      success: false,
      error:
        "Unable to create the scheduling requirement. Verify the selected groups and constraints.",
    };
  }

  revalidateSchedulingRequirementPages(data);

  return {
    success: true,
    schedulingRequirementId: data,
  };
}


// =========================================================
// UPDATE SCHEDULING REQUIREMENT
// =========================================================

export async function updateSchedulingRequirement(
  teamId: string,
  input: UpdateSchedulingRequirementInput
): Promise<SchedulingRequirementActionResult> {
  const teamValidation =
    schedulingRequirementTeamIdSchema.safeParse(
      teamId
    );

  if (!teamValidation.success) {
    return {
      success: false,
      error: "Invalid team ID.",
    };
  }

  const validation =
    updateSchedulingRequirementSchema.safeParse(
      input
    );

  if (!validation.success) {
    return {
      success: false,
      error:
        getSchedulingRequirementValidationError(
          validation.error
        ),
    };
  }

  const context =
    await getAuthorizedWorkspace(teamId);

  if (!context) {
    return {
      success: false,
      error:
        "You do not have permission to update scheduling requirements.",
    };
  }

  const { supabase } = context;

  const { data, error } = await supabase.rpc(
    "update_scheduling_requirement",
    {
      ...getRequirementRpcArgs(
        teamId,
        validation.data
      ),

      p_scheduling_requirement_id:
        validation.data.schedulingRequirementId,
    }
  );

  if (error || !data) {
    console.error(
      "Update scheduling requirement failed:",
      error
    );

    return {
      success: false,
      error:
        "Unable to update the scheduling requirement. Verify the selected groups and constraints.",
    };
  }

  revalidateSchedulingRequirementPages(data);

  return {
    success: true,
    schedulingRequirementId: data,
  };
}


// =========================================================
// ACTIVATE OR DEACTIVATE REQUIREMENT
// =========================================================

export async function setSchedulingRequirementStatus(
  teamId: string,
  schedulingRequirementId: string,
  isActive: boolean
): Promise<SchedulingRequirementActionResult> {
  const teamValidation =
    schedulingRequirementTeamIdSchema.safeParse(
      teamId
    );

  if (!teamValidation.success) {
    return {
      success: false,
      error: "Invalid team ID.",
    };
  }

  const validation =
    setSchedulingRequirementStatusSchema.safeParse({
      schedulingRequirementId,
      isActive,
    });

  if (!validation.success) {
    return {
      success: false,
      error:
        getSchedulingRequirementValidationError(
          validation.error
        ),
    };
  }

  const context =
    await getAuthorizedWorkspace(teamId);

  if (!context) {
    return {
      success: false,
      error:
        "You do not have permission to change scheduling requirement status.",
    };
  }

  const { supabase } = context;

  const { data, error } = await supabase.rpc(
    "set_scheduling_requirement_status",
    {
      p_team_id: teamId,

      p_scheduling_requirement_id:
        validation.data.schedulingRequirementId,

      p_is_active:
        validation.data.isActive,
    }
  );

  if (error || !data) {
    console.error(
      "Scheduling requirement status update failed:",
      error
    );

    return {
      success: false,
      error: isActive
        ? "Unable to activate this requirement. Verify that its assigned practice groups are active."
        : "Unable to deactivate this requirement.",
    };
  }

  revalidateSchedulingRequirementPages(data);

  return {
    success: true,
    schedulingRequirementId: data,
  };
}


// =========================================================
// DELETE SCHEDULING REQUIREMENT
// =========================================================

export async function deleteSchedulingRequirement(
  teamId: string,
  schedulingRequirementId: string
): Promise<SchedulingRequirementActionResult> {
  const teamValidation =
    schedulingRequirementTeamIdSchema.safeParse(
      teamId
    );

  if (!teamValidation.success) {
    return {
      success: false,
      error: "Invalid team ID.",
    };
  }

  const validation =
    deleteSchedulingRequirementSchema.safeParse({
      schedulingRequirementId,
    });

  if (!validation.success) {
    return {
      success: false,
      error:
        getSchedulingRequirementValidationError(
          validation.error
        ),
    };
  }

  const context =
    await getAuthorizedWorkspace(teamId);

  if (!context) {
    return {
      success: false,
      error:
        "You do not have permission to delete scheduling requirements.",
    };
  }

  const { supabase } = context;

  const { data, error } = await supabase.rpc(
    "delete_scheduling_requirement",
    {
      p_team_id: teamId,

      p_scheduling_requirement_id:
        validation.data.schedulingRequirementId,
    }
  );

  if (error || !data) {
    console.error(
      "Delete scheduling requirement failed:",
      error
    );

    return {
      success: false,
      error:
        "Unable to delete the scheduling requirement.",
    };
  }

  revalidateSchedulingRequirementPages(data);

  return {
    success: true,
    schedulingRequirementId: data,
  };
}
