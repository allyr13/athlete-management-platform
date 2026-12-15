import "server-only";

import {
  createClient,
} from "../server";

import {
  isAvailabilityType,
  isAvailabilityRecurrenceType,
  isAvailabilityPriority,
} from "../types/athlete-availability";

import {
  isClassWeekday,
} from "../types/class-schedules";

import type {
  AthleteAvailability,
  AthleteAvailabilityRow,
  AvailabilityDateRange,
} from "../types/athlete-availability";


// =========================================================
// CONSTANTS
// =========================================================

const PAGE_SIZE = 100;

const AVAILABILITY_SELECT = `
  id,
  team_athlete_id,
  team_id,
  organization_id,
  title,
  description,
  availability_type,
  recurrence_type,
  day_of_week,
  is_all_day,
  start_time,
  end_time,
  effective_start_date,
  effective_end_date,
  priority,
  is_active,
  created_at,
  updated_at
` as const;


// =========================================================
// QUERY OPTIONS
// =========================================================

export type AvailabilityQueryOptions = {
  activeOnly?: boolean;

  dateRange?: AvailabilityDateRange;
};


// =========================================================
// NORMALIZE DATABASE RECORD
// =========================================================

export function normalizeAthleteAvailability(
  row: AthleteAvailabilityRow
): AthleteAvailability {

  if (
    !isAvailabilityType(
      row.availability_type
    )
  ) {

    throw new Error(
      "Invalid athlete availability type."
    );

  }

  if (
    !isAvailabilityRecurrenceType(
      row.recurrence_type
    )
  ) {

    throw new Error(
      "Invalid athlete availability recurrence."
    );

  }

  if (
    row.day_of_week !== null &&
    !isClassWeekday(row.day_of_week)
  ) {

    throw new Error(
      "Invalid athlete availability weekday."
    );

  }

  if (
    !isAvailabilityPriority(
      row.priority
    )
  ) {

    throw new Error(
      "Invalid athlete availability priority."
    );

  }

  return {
    id:
      row.id,

    teamAthleteId:
      row.team_athlete_id,

    teamId:
      row.team_id,

    organizationId:
      row.organization_id,

    title:
      row.title,

    description:
      row.description,

    availabilityType:
      row.availability_type,

    recurrenceType:
      row.recurrence_type,

    dayOfWeek:
      row.day_of_week,

    isAllDay:
      row.is_all_day,

    startTime:
      row.start_time,

    endTime:
      row.end_time,

    effectiveStartDate:
      row.effective_start_date,

    effectiveEndDate:
      row.effective_end_date,

    priority:
      row.priority,

    isActive:
      row.is_active,

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,
  };
}


// =========================================================
// INTERNAL PAGINATED QUERY
// =========================================================

async function queryAthleteAvailability(
  teamId: string,

  organizationId: string,

  teamAthleteId?: string,

  options: AvailabilityQueryOptions = {}
): Promise<AthleteAvailability[]> {

  const supabase =
    await createClient();

  const availability:
    AthleteAvailability[] = [];

  let offset = 0;

  while (true) {

    let query = supabase
      .schema("synq")
      .from("athlete_availability")
      .select(AVAILABILITY_SELECT)
      .eq("team_id", teamId)
      .eq(
        "organization_id",
        organizationId
      );

    if (teamAthleteId) {

      query = query.eq(
        "team_athlete_id",
        teamAthleteId
      );

    }

    if (options.activeOnly) {

      query = query.eq(
        "is_active",
        true
      );

    }

    if (options.dateRange) {

      query = query
        .lte(
          "effective_start_date",
          options.dateRange.endDate
        )
        .gte(
          "effective_end_date",
          options.dateRange.startDate
        );

    }

    const {
      data,
      error,
    } = await query

      .order(
        "effective_start_date",
        { ascending: true }
      )

      .order(
        "day_of_week",
        {
          ascending: true,
          nullsFirst: true,
        }
      )

      .order(
        "start_time",
        {
          ascending: true,
          nullsFirst: true,
        }
      )

      .order(
        "id",
        { ascending: true }
      )

      .range(
        offset,
        offset + PAGE_SIZE - 1
      );

    if (error) {

      throw new Error(
        `Unable to retrieve athlete availability: ${error.message}`
      );

    }

    const rows =
      data ?? [];

    availability.push(
      ...rows.map(
        normalizeAthleteAvailability
      )
    );

    if (rows.length < PAGE_SIZE) {
      break;
    }

    offset += PAGE_SIZE;

  }

  return availability;
}


// =========================================================
// GET TEAM AVAILABILITY
// =========================================================

export async function getTeamAvailability(
  teamId: string,

  organizationId: string,

  options: AvailabilityQueryOptions = {}
): Promise<AthleteAvailability[]> {

  return queryAthleteAvailability(
    teamId,
    organizationId,
    undefined,
    options
  );
}


// =========================================================
// GET INDIVIDUAL ATHLETE AVAILABILITY
// =========================================================

export async function getAthleteAvailability(
  teamId: string,

  organizationId: string,

  teamAthleteId: string,

  options: AvailabilityQueryOptions = {}
): Promise<AthleteAvailability[]> {

  return queryAthleteAvailability(
    teamId,
    organizationId,
    teamAthleteId,
    options
  );
}


// =========================================================
// GET SINGLE AVAILABILITY RULE
// =========================================================

export async function getAthleteAvailabilityRule(
  teamId: string,

  organizationId: string,

  availabilityId: string
): Promise<AthleteAvailability | null> {

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase

    .schema("synq")

    .from("athlete_availability")

    .select(AVAILABILITY_SELECT)

    .eq(
      "team_id",
      teamId
    )

    .eq(
      "organization_id",
      organizationId
    )

    .eq(
      "id",
      availabilityId
    )

    .maybeSingle();

  if (error) {

    throw new Error(
      `Unable to retrieve availability rule: ${error.message}`
    );

  }

  return data

    ? normalizeAthleteAvailability(data)

    : null;
}


// =========================================================
// GET ACTIVE TEAM AVAILABILITY
// =========================================================

export async function getActiveTeamAvailability(
  teamId: string,

  organizationId: string,

  dateRange: AvailabilityDateRange
): Promise<AthleteAvailability[]> {

  return getTeamAvailability(
    teamId,
    organizationId,
    {
      activeOnly: true,
      dateRange,
    }
  );
}


// =========================================================
// GET ACTIVE ATHLETE AVAILABILITY
// =========================================================

export async function getActiveAthleteAvailability(
  teamId: string,

  organizationId: string,

  teamAthleteId: string,

  dateRange: AvailabilityDateRange
): Promise<AthleteAvailability[]> {

  return getAthleteAvailability(
    teamId,
    organizationId,
    teamAthleteId,
    {
      activeOnly: true,
      dateRange,
    }
  );
}


// =========================================================
// MANAGEMENT PERMISSIONS
// =========================================================

export async function canManageAthleteAvailability(
  teamId: string
): Promise<boolean> {

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase

    .schema("synq")

    .rpc(
      "can_manage_athlete_availability",
      {
        p_team_id: teamId,
      }
    );

  if (error) {

    throw new Error(
      `Unable to verify availability permissions: ${error.message}`
    );

  }

  return data === true;
}


// =========================================================
// ACCESS PERMISSIONS
// =========================================================

export async function canAccessAthleteAvailability(
  teamId: string
): Promise<boolean> {

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase

    .schema("core")

    .rpc(
      "can_access_product",
      {
        p_team_id: teamId,
        p_product_slug: "synq",
      }
    );

  if (error) {

    throw new Error(
      `Unable to verify availability access: ${error.message}`
    );

  }

  return data === true;
}