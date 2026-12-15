
import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "../server";

import type { Database } from "../database.types";

import {
  groupSchedulingRequirementAssignments,
  normalizeSchedulingRequirement,
  resolveSchedulingRequirement,
  resolveSchedulingRequirements,
  sortSchedulingRequirements,
  type SchedulingRequirement,
  type SchedulingRequirementRow,
  type SchedulingRequirementGroupRow,
  type SchedulingRequirementQueryOptions,
  type ResolvedSchedulingRequirement,
} from "../types/scheduling-requirements";

import type {
  ResolvedPracticeGroup,
} from "../types/practice-groups";


// =========================================================
// EXTENDED DATABASE TYPES
// =========================================================

type SchedulingRequirementTable = {
  Row: SchedulingRequirementRow;
  Insert: Partial<SchedulingRequirementRow>;
  Update: Partial<SchedulingRequirementRow>;
  Relationships: [];
};

type SchedulingRequirementGroupTable = {
  Row: SchedulingRequirementGroupRow;
  Insert: Partial<SchedulingRequirementGroupRow>;
  Update: Partial<SchedulingRequirementGroupRow>;
  Relationships: [];
};

type SchedulingRequirementPermissionFunction = {
  Args: {
    p_team_id: string;
  };
  Returns: boolean;
};

type SchedulingRequirementsDatabase =
  Omit<Database, "synq"> & {
    synq: Omit<
      Database["synq"],
      "Tables" | "Functions"
    > & {
      Tables: Database["synq"]["Tables"] & {
        scheduling_requirements:
          SchedulingRequirementTable;

        scheduling_requirement_groups:
          SchedulingRequirementGroupTable;
      };

      Functions: Database["synq"]["Functions"] & {
        can_access_scheduling_requirements:
          SchedulingRequirementPermissionFunction;

        can_manage_scheduling_requirements:
          SchedulingRequirementPermissionFunction;
      };
    };
  };


// =========================================================
// TYPED SUPABASE CLIENT
// =========================================================

async function createSchedulingRequirementsClient() {
  const supabase = await createClient();

  return (
    supabase as unknown as SupabaseClient<
      SchedulingRequirementsDatabase,
      "core"
    >
  ).schema("synq");
}


// =========================================================
// QUERY CONSTANTS
// =========================================================

const QUERY_PAGE_SIZE = 500;

const ASSIGNMENT_BATCH_SIZE = 100;


// =========================================================
// ACCESS PERMISSIONS
// =========================================================

export async function canAccessSchedulingRequirements(
  teamId: string
): Promise<boolean> {
  const supabase =
    await createSchedulingRequirementsClient();

  const { data, error } = await supabase.rpc(
    "can_access_scheduling_requirements",
    {
      p_team_id: teamId,
    }
  );

  if (error) {
    throw new Error(
      `Unable to verify scheduling requirement access: ${error.message}`
    );
  }

  return data === true;
}


// =========================================================
// MANAGEMENT PERMISSIONS
// =========================================================

export async function canManageSchedulingRequirements(
  teamId: string
): Promise<boolean> {
  const supabase =
    await createSchedulingRequirementsClient();

  const { data, error } = await supabase.rpc(
    "can_manage_scheduling_requirements",
    {
      p_team_id: teamId,
    }
  );

  if (error) {
    throw new Error(
      `Unable to verify scheduling requirement management permissions: ${error.message}`
    );
  }

  return data === true;
}


// =========================================================
// GET SCHEDULING REQUIREMENT ROWS
// =========================================================

async function getSchedulingRequirementRows(
  teamId: string,
  organizationId: string,
  options: SchedulingRequirementQueryOptions = {}
): Promise<SchedulingRequirementRow[]> {
  if (
    options.eventTypes !== undefined &&
    options.eventTypes.length === 0
  ) {
    return [];
  }

  const supabase =
    await createSchedulingRequirementsClient();

  const rows: SchedulingRequirementRow[] = [];

  let offset = 0;

  while (true) {
    let query = supabase
      .from("scheduling_requirements")
      .select("*")
      .eq("team_id", teamId)
      .eq("organization_id", organizationId);

    if (options.activeOnly) {
      query = query.eq("is_active", true);
    }

    if (options.eventTypes !== undefined) {
      query = query.in(
        "event_type",
        [...options.eventTypes]
      );
    }

    const { data, error } = await query
      .order("is_active", {
        ascending: false,
      })
      .order("sort_order", {
        ascending: true,
      })
      .order("priority", {
        ascending: false,
      })
      .order("name", {
        ascending: true,
      })
      .order("id", {
        ascending: true,
      })
      .range(
        offset,
        offset + QUERY_PAGE_SIZE - 1
      );

    if (error) {
      throw new Error(
        `Unable to retrieve scheduling requirements: ${error.message}`
      );
    }

    const page = data ?? [];

    rows.push(...page);

    if (page.length < QUERY_PAGE_SIZE) {
      break;
    }

    offset += page.length;
  }

  return rows;
}


// =========================================================
// GET SCHEDULING REQUIREMENT GROUP ASSIGNMENTS
// =========================================================

async function getSchedulingRequirementGroupRows(
  schedulingRequirementIds: readonly string[]
): Promise<SchedulingRequirementGroupRow[]> {
  const uniqueRequirementIds = [
    ...new Set(schedulingRequirementIds),
  ];

  if (uniqueRequirementIds.length === 0) {
    return [];
  }

  const supabase =
    await createSchedulingRequirementsClient();

  const rows: SchedulingRequirementGroupRow[] = [];

  for (
    let batchStart = 0;
    batchStart < uniqueRequirementIds.length;
    batchStart += ASSIGNMENT_BATCH_SIZE
  ) {
    const batch = uniqueRequirementIds.slice(
      batchStart,
      batchStart + ASSIGNMENT_BATCH_SIZE
    );

    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("scheduling_requirement_groups")
        .select("*")
        .in(
          "scheduling_requirement_id",
          batch
        )
        .order("scheduling_requirement_id", {
          ascending: true,
        })
        .order("practice_group_id", {
          ascending: true,
        })
        .range(
          offset,
          offset + QUERY_PAGE_SIZE - 1
        );

      if (error) {
        throw new Error(
          `Unable to retrieve scheduling requirement assignments: ${error.message}`
        );
      }

      const page = data ?? [];

      rows.push(...page);

      if (page.length < QUERY_PAGE_SIZE) {
        break;
      }

      offset += page.length;
    }
  }

  return rows;
}


// =========================================================
// GET TEAM SCHEDULING REQUIREMENTS
// =========================================================

export async function getTeamSchedulingRequirements(
  teamId: string,
  organizationId: string,
  options: SchedulingRequirementQueryOptions = {}
): Promise<SchedulingRequirement[]> {
  if (
    options.practiceGroupIds !== undefined &&
    options.practiceGroupIds.length === 0
  ) {
    return [];
  }

  const requirementRows =
    await getSchedulingRequirementRows(
      teamId,
      organizationId,
      options
    );

  if (requirementRows.length === 0) {
    return [];
  }

  const requirementIds = requirementRows.map(
    (requirement) => requirement.id
  );

  const assignmentRows =
    await getSchedulingRequirementGroupRows(
      requirementIds
    );

  const assignmentsByRequirement =
    groupSchedulingRequirementAssignments(
      assignmentRows
    );

  let requirements = requirementRows.map(
    (row) =>
      normalizeSchedulingRequirement(
        row,
        assignmentsByRequirement.get(row.id) ?? []
      )
  );

  if (options.practiceGroupIds !== undefined) {
    const requestedGroupIds = new Set(
      options.practiceGroupIds
    );

    requirements = requirements.filter(
      (requirement) =>
        requirement.practiceGroupIds.some(
          (groupId) =>
            requestedGroupIds.has(groupId)
        )
    );
  }

  return sortSchedulingRequirements(
    requirements
  );
}


// =========================================================
// GET ACTIVE SCHEDULING REQUIREMENTS
// =========================================================

export async function getActiveTeamSchedulingRequirements(
  teamId: string,
  organizationId: string
): Promise<SchedulingRequirement[]> {
  return getTeamSchedulingRequirements(
    teamId,
    organizationId,
    {
      activeOnly: true,
    }
  );
}


// =========================================================
// GET SINGLE SCHEDULING REQUIREMENT
// =========================================================

export async function getSchedulingRequirement(
  teamId: string,
  organizationId: string,
  schedulingRequirementId: string
): Promise<SchedulingRequirement | null> {
  const supabase =
    await createSchedulingRequirementsClient();

  const { data, error } = await supabase
    .from("scheduling_requirements")
    .select("*")
    .eq("id", schedulingRequirementId)
    .eq("team_id", teamId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to retrieve scheduling requirement: ${error.message}`
    );
  }

  if (!data) {
    return null;
  }

  const assignmentRows =
    await getSchedulingRequirementGroupRows(
      [schedulingRequirementId]
    );

  const practiceGroupIds = assignmentRows.map(
    (assignment) =>
      assignment.practice_group_id
  );

  return normalizeSchedulingRequirement(
    data,
    practiceGroupIds
  );
}


// =========================================================
// GET REQUIREMENTS FOR PRACTICE GROUP
// =========================================================

export async function getPracticeGroupSchedulingRequirements(
  teamId: string,
  organizationId: string,
  practiceGroupId: string,
  activeOnly = false
): Promise<SchedulingRequirement[]> {
  return getTeamSchedulingRequirements(
    teamId,
    organizationId,
    {
      activeOnly,
      practiceGroupIds: [practiceGroupId],
    }
  );
}


// =========================================================
// GET RESOLVED TEAM SCHEDULING REQUIREMENTS
// =========================================================

export async function getResolvedTeamSchedulingRequirements(
  teamId: string,
  organizationId: string,
  groups: readonly ResolvedPracticeGroup[],
  options: SchedulingRequirementQueryOptions = {}
): Promise<ResolvedSchedulingRequirement[]> {
  const requirements =
    await getTeamSchedulingRequirements(
      teamId,
      organizationId,
      options
    );

  return resolveSchedulingRequirements(
    requirements,
    groups
  );
}


// =========================================================
// GET RESOLVED SCHEDULING REQUIREMENT
// =========================================================

export async function getResolvedSchedulingRequirement(
  teamId: string,
  organizationId: string,
  schedulingRequirementId: string,
  groups: readonly ResolvedPracticeGroup[]
): Promise<ResolvedSchedulingRequirement | null> {
  const requirement =
    await getSchedulingRequirement(
      teamId,
      organizationId,
      schedulingRequirementId
    );

  if (!requirement) {
    return null;
  }

  return resolveSchedulingRequirement(
    requirement,
    groups
  );
}


// =========================================================
// GET SCHEDULABLE TEAM REQUIREMENTS
// =========================================================

export async function getSchedulableTeamRequirements(
  teamId: string,
  organizationId: string,
  groups: readonly ResolvedPracticeGroup[]
): Promise<ResolvedSchedulingRequirement[]> {
  const requirements =
    await getResolvedTeamSchedulingRequirements(
      teamId,
      organizationId,
      groups,
      {
        activeOnly: true,
      }
    );

  return requirements.filter(
    (requirement) =>
      requirement.isSchedulable
  );
}
