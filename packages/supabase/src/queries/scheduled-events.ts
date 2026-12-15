import "server-only";

import { createClient } from "../server";

import type {
  ResolvedPracticeGroup,
} from "../types/practice-groups";

import {
  normalizeScheduledEvent,
  groupScheduledEventAssignments,
  resolveScheduledEvent,
  resolveScheduledEvents,
  sortScheduledEvents,
  type ScheduledEvent,
  type ScheduledEventRow,
  type ScheduledEventGroupRow,
  type ScheduledEventQueryOptions,
  type ResolvedScheduledEvent,
} from "../types/scheduled-events";


// =========================================================
// QUERY CONSTANTS
// =========================================================

const QUERY_PAGE_SIZE = 500;

const ASSIGNMENT_BATCH_SIZE = 100;


// =========================================================
// QUERY OPTION VALIDATION
// =========================================================

function validateScheduledEventQueryOptions(
  options: ScheduledEventQueryOptions
): void {
  if (
    options.startDate &&
    options.endDate &&
    options.startDate > options.endDate
  ) {
    throw new Error(
      "Schedule start date must be before or equal to the end date."
    );
  }
}


// =========================================================
// GET SCHEDULED EVENT ROWS
// =========================================================

async function getScheduledEventRows(
  teamId: string,
  organizationId: string,
  options: ScheduledEventQueryOptions = {}
): Promise<ScheduledEventRow[]> {
  validateScheduledEventQueryOptions(
    options
  );

  const supabase = await createClient();

  const rows: ScheduledEventRow[] = [];

  let offset = 0;

  while (true) {
    let query = supabase
      .schema("synq")
      .from("scheduled_events")
      .select("*")
      .eq("team_id", teamId)
      .eq("organization_id", organizationId);

    if (options.startDate) {
      query = query.gte(
        "event_date",
        options.startDate
      );
    }

    if (options.endDate) {
      query = query.lte(
        "event_date",
        options.endDate
      );
    }

    if (
      options.eventTypes &&
      options.eventTypes.length > 0
    ) {
      query = query.in(
        "event_type",
        [...options.eventTypes]
      );
    }

    const { data, error } = await query
      .order("event_date", {
        ascending: true,
      })
      .order("start_time", {
        ascending: true,
      })
      .order("end_time", {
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
        `Failed to retrieve scheduled events: ${error.message}`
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
// GET SCHEDULED EVENT GROUP ASSIGNMENTS
// =========================================================

async function getScheduledEventGroupRows(
  teamId: string,
  organizationId: string,
  scheduledEventIds: readonly string[]
): Promise<ScheduledEventGroupRow[]> {
  const uniqueEventIds = [
    ...new Set(scheduledEventIds),
  ];

  if (uniqueEventIds.length === 0) {
    return [];
  }

  const supabase = await createClient();

  const rows: ScheduledEventGroupRow[] = [];

  for (
    let batchStart = 0;
    batchStart < uniqueEventIds.length;
    batchStart += ASSIGNMENT_BATCH_SIZE
  ) {
    const batch = uniqueEventIds.slice(
      batchStart,
      batchStart + ASSIGNMENT_BATCH_SIZE
    );

    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .schema("synq")
        .from("scheduled_event_groups")
        .select("*")
        .eq("team_id", teamId)
        .eq("organization_id", organizationId)
        .in("scheduled_event_id", batch)
        .order("scheduled_event_id", {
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
          `Failed to retrieve scheduled event groups: ${error.message}`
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
// GET TEAM SCHEDULED EVENTS
// =========================================================

export async function getTeamScheduledEvents(
  teamId: string,
  organizationId: string,
  options: ScheduledEventQueryOptions = {}
): Promise<ScheduledEvent[]> {
  const eventRows =
    await getScheduledEventRows(
      teamId,
      organizationId,
      options
    );

  if (eventRows.length === 0) {
    return [];
  }

  const eventIds = eventRows.map(
    (event) => event.id
  );

  const assignmentRows =
    await getScheduledEventGroupRows(
      teamId,
      organizationId,
      eventIds
    );

  const assignmentsByEvent =
    groupScheduledEventAssignments(
      assignmentRows
    );

  const events = eventRows.map(
    (row) =>
      normalizeScheduledEvent(
        row,
        assignmentsByEvent.get(row.id) ?? []
      )
  );

  return sortScheduledEvents(events);
}


// =========================================================
// GET TEAM SCHEDULED EVENTS BY DATE RANGE
// =========================================================

export async function getTeamScheduledEventsForDateRange(
  teamId: string,
  organizationId: string,
  startDate: string,
  endDate: string
): Promise<ScheduledEvent[]> {
  return getTeamScheduledEvents(
    teamId,
    organizationId,
    {
      startDate,
      endDate,
    }
  );
}


// =========================================================
// GET SINGLE SCHEDULED EVENT
// =========================================================

export async function getScheduledEvent(
  teamId: string,
  organizationId: string,
  scheduledEventId: string
): Promise<ScheduledEvent | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .from("scheduled_events")
    .select("*")
    .eq("id", scheduledEventId)
    .eq("team_id", teamId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to retrieve scheduled event: ${error.message}`
    );
  }

  if (!data) {
    return null;
  }

  const assignmentRows =
    await getScheduledEventGroupRows(
      teamId,
      organizationId,
      [scheduledEventId]
    );

  const practiceGroupIds =
    assignmentRows.map(
      (assignment) =>
        assignment.practice_group_id
    );

  return normalizeScheduledEvent(
    data,
    practiceGroupIds
  );
}


// =========================================================
// GET RESOLVED TEAM SCHEDULED EVENTS
// =========================================================

export async function getResolvedTeamScheduledEvents(
  teamId: string,
  organizationId: string,
  groups: readonly ResolvedPracticeGroup[],
  options: ScheduledEventQueryOptions = {}
): Promise<ResolvedScheduledEvent[]> {
  const events =
    await getTeamScheduledEvents(
      teamId,
      organizationId,
      options
    );

  return resolveScheduledEvents(
    events,
    groups
  );
}


// =========================================================
// GET RESOLVED SCHEDULED EVENT
// =========================================================

export async function getResolvedScheduledEvent(
  teamId: string,
  organizationId: string,
  scheduledEventId: string,
  groups: readonly ResolvedPracticeGroup[]
): Promise<ResolvedScheduledEvent | null> {
  const event = await getScheduledEvent(
    teamId,
    organizationId,
    scheduledEventId
  );

  if (!event) {
    return null;
  }

  return resolveScheduledEvent(
    event,
    groups
  );
}


// =========================================================
// SCHEDULE ACCESS PERMISSIONS
// =========================================================

export async function canAccessScheduledEvents(
  teamId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .rpc(
      "can_access_scheduled_events",
      {
        p_team_id: teamId,
      }
    );

  if (error) {
    throw new Error(
      `Failed to verify schedule access: ${error.message}`
    );
  }

  return data === true;
}


// =========================================================
// SCHEDULE MANAGEMENT PERMISSIONS
// =========================================================

export async function canManageScheduledEvents(
  teamId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .rpc(
      "can_manage_scheduled_events",
      {
        p_team_id: teamId,
      }
    );

  if (error) {
    throw new Error(
      `Failed to verify schedule management permissions: ${error.message}`
    );
  }

  return data === true;
}