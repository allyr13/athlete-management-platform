import "server-only";

import { createClient } from "../server";

import {
  isPracticeGroupMembershipType,
  isPracticeGroupColor,
  sortPracticeGroups,
  resolvePracticeGroups,
  resolvePracticeGroup,
  type PracticeGroup,
  type PracticeGroupRow,
  type PracticeGroupPositionRow,
  type PracticeGroupMemberRow,
  type PracticeGroupMembershipType,
  type ResolvedPracticeGroup,
} from "../types/practice-groups";

import type {
  RosterAthlete,
} from "../types/athletes";


// =========================================================
// QUERY OPTIONS
// =========================================================

export type PracticeGroupQueryOptions = {
  activeOnly?: boolean;

  membershipType?: PracticeGroupMembershipType;
};


// =========================================================
// QUERY CONSTANTS
// =========================================================

const QUERY_PAGE_SIZE = 100;

const GROUP_ID_BATCH_SIZE = 100;


// =========================================================
// ERROR HANDLING
// =========================================================

function throwPracticeGroupQueryError(
  operation: string,
  error: { message: string }
): never {
  throw new Error(
    `${operation}: ${error.message}`
  );
}


// =========================================================
// ARRAY UTILITIES
// =========================================================

function getUniqueIds(
  ids: readonly string[]
): string[] {
  return Array.from(
    new Set(ids)
  ).sort();
}

function chunkIds(
  ids: readonly string[],
  chunkSize = GROUP_ID_BATCH_SIZE
): string[][] {
  const chunks: string[][] = [];

  for (
    let index = 0;
    index < ids.length;
    index += chunkSize
  ) {
    chunks.push(
      ids.slice(
        index,
        index + chunkSize
      )
    );
  }

  return chunks;
}


// =========================================================
// NORMALIZE PRACTICE GROUP
// =========================================================

export function normalizePracticeGroup(
  row: PracticeGroupRow,
  positions: readonly PracticeGroupPositionRow[] = [],
  members: readonly PracticeGroupMemberRow[] = []
): PracticeGroup {
  if (
    !isPracticeGroupMembershipType(
      row.membership_type
    )
  ) {
    throw new Error(
      `Invalid practice group membership type: ${row.membership_type}`
    );
  }

  if (
    !isPracticeGroupColor(
      row.color
    )
  ) {
    throw new Error(
      `Invalid practice group color: ${row.color}`
    );
  }


  // =======================================================
  // POSITION ASSIGNMENTS
  // =======================================================

  const positionIds = getUniqueIds(
    positions
      .filter(
        (position) =>
          position.practice_group_id ===
          row.id
      )
      .map(
        (position) =>
          position.position_id
      )
  );


  // =======================================================
  // MANUAL ATHLETE ASSIGNMENTS
  // =======================================================

  const teamAthleteIds = getUniqueIds(
    members
      .filter(
        (member) =>
          member.practice_group_id ===
            row.id &&
          member.team_id ===
            row.team_id &&
          member.organization_id ===
            row.organization_id
      )
      .map(
        (member) =>
          member.team_athlete_id
      )
  );


  // =======================================================
  // NORMALIZED GROUP
  // =======================================================

  return {
    id: row.id,

    teamId: row.team_id,

    organizationId:
      row.organization_id,

    name: row.name,

    description: row.description,

    membershipType:
      row.membership_type,

    color: row.color.toUpperCase(),

    sortOrder: row.sort_order,

    isActive: row.is_active,

    positionIds,

    teamAthleteIds,

    createdAt: row.created_at,

    updatedAt: row.updated_at,
  };
}


// =========================================================
// GROUP POSITION ROWS BY PRACTICE GROUP
// =========================================================

function groupPositionRows(
  rows: readonly PracticeGroupPositionRow[]
): Map<string, PracticeGroupPositionRow[]> {
  const grouped =
    new Map<
      string,
      PracticeGroupPositionRow[]
    >();

  for (const row of rows) {
    const existing =
      grouped.get(
        row.practice_group_id
      ) ?? [];

    existing.push(row);

    grouped.set(
      row.practice_group_id,
      existing
    );
  }

  return grouped;
}


// =========================================================
// GROUP MEMBER ROWS BY PRACTICE GROUP
// =========================================================

function groupMemberRows(
  rows: readonly PracticeGroupMemberRow[]
): Map<string, PracticeGroupMemberRow[]> {
  const grouped =
    new Map<
      string,
      PracticeGroupMemberRow[]
    >();

  for (const row of rows) {
    const existing =
      grouped.get(
        row.practice_group_id
      ) ?? [];

    existing.push(row);

    grouped.set(
      row.practice_group_id,
      existing
    );
  }

  return grouped;
}


// =========================================================
// GET PRACTICE GROUP ROWS
// =========================================================

async function getPracticeGroupRows(
  teamId: string,
  organizationId: string,
  options: PracticeGroupQueryOptions = {}
): Promise<PracticeGroupRow[]> {
  const supabase =
    await createClient();

  const rows: PracticeGroupRow[] = [];

  let offset = 0;

  while (true) {
    let query = supabase
      .schema("synq")
      .from("practice_groups")
      .select("*")
      .eq("team_id", teamId)
      .eq(
        "organization_id",
        organizationId
      );


    // =====================================================
    // OPTIONAL FILTERS
    // =====================================================

    if (options.activeOnly) {
      query = query.eq(
        "is_active",
        true
      );
    }

    if (options.membershipType) {
      query = query.eq(
        "membership_type",
        options.membershipType
      );
    }


    // =====================================================
    // PAGINATED QUERY
    // =====================================================

    const { data, error } = await query
      .order("id", {
        ascending: true,
      })
      .range(
        offset,
        offset + QUERY_PAGE_SIZE - 1
      );

    if (error) {
      throwPracticeGroupQueryError(
        "Unable to retrieve practice groups",
        error
      );
    }

    const page = data ?? [];

    rows.push(...page);

    if (
      page.length < QUERY_PAGE_SIZE
    ) {
      break;
    }

    offset += QUERY_PAGE_SIZE;
  }

  return rows;
}


// =========================================================
// GET PRACTICE GROUP POSITION ROWS
// =========================================================

async function getPracticeGroupPositionRows(
  practiceGroupIds: readonly string[]
): Promise<PracticeGroupPositionRow[]> {
  const uniqueGroupIds =
    getUniqueIds(practiceGroupIds);

  if (uniqueGroupIds.length === 0) {
    return [];
  }

  const supabase =
    await createClient();

  const rows: PracticeGroupPositionRow[] = [];

  const batches =
    chunkIds(uniqueGroupIds);

  for (const batch of batches) {
    let offset = 0;

    while (true) {
      const { data, error } =
        await supabase
          .schema("synq")
          .from("practice_group_positions")
          .select("*")
          .in(
            "practice_group_id",
            batch
          )
          .order("practice_group_id", {
            ascending: true,
          })
          .order("position_id", {
            ascending: true,
          })
          .range(
            offset,
            offset + QUERY_PAGE_SIZE - 1
          );

      if (error) {
        throwPracticeGroupQueryError(
          "Unable to retrieve practice group positions",
          error
        );
      }

      const page = data ?? [];

      rows.push(...page);

      if (
        page.length < QUERY_PAGE_SIZE
      ) {
        break;
      }

      offset += QUERY_PAGE_SIZE;
    }
  }

  return rows;
}


// =========================================================
// GET PRACTICE GROUP MEMBER ROWS
// =========================================================

async function getPracticeGroupMemberRows(
  teamId: string,
  organizationId: string,
  practiceGroupIds: readonly string[]
): Promise<PracticeGroupMemberRow[]> {
  const uniqueGroupIds =
    getUniqueIds(practiceGroupIds);

  if (uniqueGroupIds.length === 0) {
    return [];
  }

  const supabase =
    await createClient();

  const rows: PracticeGroupMemberRow[] = [];

  const batches =
    chunkIds(uniqueGroupIds);

  for (const batch of batches) {
    let offset = 0;

    while (true) {
      const { data, error } =
        await supabase
          .schema("synq")
          .from("practice_group_members")
          .select("*")
          .eq(
            "team_id",
            teamId
          )
          .eq(
            "organization_id",
            organizationId
          )
          .in(
            "practice_group_id",
            batch
          )
          .order("practice_group_id", {
            ascending: true,
          })
          .order("team_athlete_id", {
            ascending: true,
          })
          .range(
            offset,
            offset + QUERY_PAGE_SIZE - 1
          );

      if (error) {
        throwPracticeGroupQueryError(
          "Unable to retrieve practice group members",
          error
        );
      }

      const page = data ?? [];

      rows.push(...page);

      if (
        page.length < QUERY_PAGE_SIZE
      ) {
        break;
      }

      offset += QUERY_PAGE_SIZE;
    }
  }

  return rows;
}


// =========================================================
// HYDRATE PRACTICE GROUPS
// =========================================================

async function hydratePracticeGroups(
  teamId: string,
  organizationId: string,
  rows: readonly PracticeGroupRow[]
): Promise<PracticeGroup[]> {
  if (rows.length === 0) {
    return [];
  }


  // =======================================================
  // IDENTIFY REQUIRED ASSIGNMENTS
  // =======================================================

  const positionGroupIds = rows
    .filter(
      (row) =>
        row.membership_type ===
        "position_based"
    )
    .map(
      (row) => row.id
    );

  const manualGroupIds = rows
    .filter(
      (row) =>
        row.membership_type ===
        "manual"
    )
    .map(
      (row) => row.id
    );


  // =======================================================
  // FETCH ASSIGNMENTS IN PARALLEL
  // =======================================================

  const [
    positionRows,
    memberRows,
  ] = await Promise.all([
    getPracticeGroupPositionRows(
      positionGroupIds
    ),

    getPracticeGroupMemberRows(
      teamId,
      organizationId,
      manualGroupIds
    ),
  ]);


  // =======================================================
  // GROUP ASSIGNMENTS
  // =======================================================

  const positionsByGroup =
    groupPositionRows(
      positionRows
    );

  const membersByGroup =
    groupMemberRows(
      memberRows
    );


  // =======================================================
  // NORMALIZE GROUPS
  // =======================================================

  const groups = rows.map(
    (row) =>
      normalizePracticeGroup(
        row,

        positionsByGroup.get(
          row.id
        ) ?? [],

        membersByGroup.get(
          row.id
        ) ?? []
      )
  );

  return sortPracticeGroups(
    groups
  );
}


// =========================================================
// GET TEAM PRACTICE GROUPS
// =========================================================

export async function getTeamPracticeGroups(
  teamId: string,
  organizationId: string,
  options: PracticeGroupQueryOptions = {}
): Promise<PracticeGroup[]> {
  const rows =
    await getPracticeGroupRows(
      teamId,
      organizationId,
      options
    );

  return hydratePracticeGroups(
    teamId,
    organizationId,
    rows
  );
}


// =========================================================
// GET ACTIVE TEAM PRACTICE GROUPS
// =========================================================

export async function getActiveTeamPracticeGroups(
  teamId: string,
  organizationId: string
): Promise<PracticeGroup[]> {
  return getTeamPracticeGroups(
    teamId,
    organizationId,
    {
      activeOnly: true,
    }
  );
}


// =========================================================
// GET SINGLE PRACTICE GROUP
// =========================================================

export async function getPracticeGroup(
  teamId: string,
  organizationId: string,
  practiceGroupId: string
): Promise<PracticeGroup | null> {
  const supabase =
    await createClient();

  const { data, error } =
    await supabase
      .schema("synq")
      .from("practice_groups")
      .select("*")
      .eq("id", practiceGroupId)
      .eq("team_id", teamId)
      .eq(
        "organization_id",
        organizationId
      )
      .maybeSingle();

  if (error) {
    throwPracticeGroupQueryError(
      "Unable to retrieve practice group",
      error
    );
  }

  if (!data) {
    return null;
  }

  const groups =
    await hydratePracticeGroups(
      teamId,
      organizationId,
      [data]
    );

  return groups[0] ?? null;
}


// =========================================================
// GET RESOLVED TEAM PRACTICE GROUPS
// =========================================================

export async function getResolvedTeamPracticeGroups(
  teamId: string,
  organizationId: string,
  roster: readonly RosterAthlete[],
  options: PracticeGroupQueryOptions = {}
): Promise<ResolvedPracticeGroup[]> {
  const groups =
    await getTeamPracticeGroups(
      teamId,
      organizationId,
      options
    );

  return resolvePracticeGroups(
    groups,
    roster
  );
}


// =========================================================
// GET RESOLVED PRACTICE GROUP
// =========================================================

export async function getResolvedPracticeGroup(
  teamId: string,
  organizationId: string,
  practiceGroupId: string,
  roster: readonly RosterAthlete[]
): Promise<ResolvedPracticeGroup | null> {
  const group =
    await getPracticeGroup(
      teamId,
      organizationId,
      practiceGroupId
    );

  if (!group) {
    return null;
  }

  return resolvePracticeGroup(
    group,
    roster
  );
}


// =========================================================
// PRACTICE GROUP MANAGEMENT PERMISSIONS
// =========================================================

export async function canManagePracticeGroups(
  teamId: string
): Promise<boolean> {
  const supabase =
    await createClient();

  const { data, error } =
    await supabase
      .schema("synq")
      .rpc(
        "can_manage_practice_groups",
        {
          p_team_id: teamId,
        }
      );

  if (error) {
    throwPracticeGroupQueryError(
      "Unable to verify practice group management permissions",
      error
    );
  }

  return data === true;
}


// =========================================================
// PRACTICE GROUP ACCESS PERMISSIONS
// =========================================================

export async function canAccessPracticeGroups(
  teamId: string
): Promise<boolean> {
  const supabase =
    await createClient();

  const { data, error } =
    await supabase
      .schema("core")
      .rpc(
        "can_access_product",
        {
          p_team_id: teamId,

          p_product_slug: "synq",
        }
      );

  if (error) {
    throwPracticeGroupQueryError(
      "Unable to verify practice group access permissions",
      error
    );
  }

  return data === true;
}