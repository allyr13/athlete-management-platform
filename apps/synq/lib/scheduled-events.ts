import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";

import {
  getTeamScheduledEvents,
  getScheduledEvent,
  canAccessScheduledEvents,
  canManageScheduledEvents,
} from "@repo/supabase/queries/scheduled-events";

import {
  resolveScheduledEvent,
  resolveScheduledEvents,
  getScheduledEventSummary,
  type ResolvedScheduledEvent,
} from "@repo/supabase/types/scheduled-events";

import {
  getSynQPracticeGroups,
} from "./practice-groups";

import {
  getCalendarWeek,
  getCalendarWeekStart,
  getCalendarWeekEnd,
} from "./weekly-calendar";


// =========================================================
// TYPES
// =========================================================

export type ScheduledEventPermissions = {
  canView: boolean;
  canManage: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

export type ScheduleDateRange = {
  startDate: string;
  endDate: string;
};


// =========================================================
// DATE VALIDATION
// =========================================================

export function isValidScheduleDate(
  value: string
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00.000Z`
  );

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return (
    date.toISOString().slice(0, 10) === value
  );
}


// =========================================================
// SCHEDULE PERMISSIONS
// =========================================================

const getSynQSchedulePermissions = cache(
  async (
    teamId: string
  ): Promise<ScheduledEventPermissions> => {
    const [canView, canManageEvents] =
      await Promise.all([
        canAccessScheduledEvents(teamId),
        canManageScheduledEvents(teamId),
      ]);

    const canManage =
      canView && canManageEvents;

    return {
      canView,
      canManage,
      canCreate: canManage,
      canEdit: canManage,
      canDelete: canManage,
    };
  }
);


// =========================================================
// GET SCHEDULE CONTEXT
// =========================================================

export const getSynQScheduledEvents = cache(
  async (referenceDate?: string) => {
    const practiceGroupContext =
      await getSynQPracticeGroups();

    const {
      organization,
      team,
      academicTerm,
      workingTerm,
      localDate,
      roster,
      currentRoster,
      groups,
      activeGroups,
      inactiveGroups,
      schedulableGroups,
    } = practiceGroupContext;


    // =====================================================
    // DETERMINE SELECTED WEEK
    // =====================================================

    const selectedDate =
      referenceDate &&
      isValidScheduleDate(referenceDate)
        ? referenceDate
        : localDate;

    const weekStartDate =
      getCalendarWeekStart(selectedDate);

    const weekEndDate =
      getCalendarWeekEnd(selectedDate);


    // Manual scheduling is not restricted
    // to academic term boundaries.

    const week = getCalendarWeek(
      weekStartDate,
      localDate,
      weekStartDate,
      weekEndDate
    );

    const dateRange: ScheduleDateRange = {
      startDate: week.startDate,
      endDate: week.endDate,
    };


    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    const permissions =
      await getSynQSchedulePermissions(
        team.id
      );

    if (!permissions.canView) {
      notFound();
    }


    // =====================================================
    // RETRIEVE SCHEDULED EVENTS
    // =====================================================

    const scheduledEvents =
      await getTeamScheduledEvents(
        team.id,
        organization.id,
        dateRange
      );


    // =====================================================
    // RESOLVE PRACTICE GROUPS AND ATHLETES
    // =====================================================

    const events = resolveScheduledEvents(
      scheduledEvents,
      groups
    );


    // =====================================================
    // EVENT SUMMARIES
    // =====================================================

    const summary =
      getScheduledEventSummary(events);

    const eventsWithoutParticipants =
      events.filter(
        (event) => !event.hasParticipants
      );

    const eventsWithInactiveGroups =
      events.filter(
        (event) =>
          event.hasInactivePracticeGroups
      );

    const eventsWithUnresolvedGroups =
      events.filter(
        (event) =>
          event.hasUnresolvedPracticeGroups
      );


    // =====================================================
    // RETURN SCHEDULE CONTEXT
    // =====================================================

    return {
      organization,
      team,

      academicTerm,
      workingTerm,

      localDate,
      selectedDate,

      week,
      dateRange,

      roster,
      currentRoster,

      groups,
      activeGroups,
      inactiveGroups,
      schedulableGroups,

      scheduledEvents,
      events,

      eventsWithoutParticipants,
      eventsWithInactiveGroups,
      eventsWithUnresolvedGroups,

      summary,
      permissions,

      hasEvents: events.length > 0,

      hasSchedulableGroups:
        schedulableGroups.length > 0,

      hasCurrentAthletes:
        currentRoster.length > 0,
    };
  }
);


// =========================================================
// GET INDIVIDUAL SCHEDULED EVENT
// =========================================================

export const getSynQScheduledEvent = cache(
  async (scheduledEventId: string) => {
    const practiceGroupContext =
      await getSynQPracticeGroups();

    const {
      organization,
      team,
      academicTerm,
      workingTerm,
      localDate,
      roster,
      currentRoster,
      groups,
      activeGroups,
      inactiveGroups,
      schedulableGroups,
    } = practiceGroupContext;


    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    const permissions =
      await getSynQSchedulePermissions(
        team.id
      );

    if (!permissions.canView) {
      notFound();
    }


    // =====================================================
    // RETRIEVE SCHEDULED EVENT
    // =====================================================

    const scheduledEvent =
      await getScheduledEvent(
        team.id,
        organization.id,
        scheduledEventId
      );

    if (!scheduledEvent) {
      notFound();
    }


    // =====================================================
    // RESOLVE EVENT MEMBERSHIP
    // =====================================================

    const event = resolveScheduledEvent(
      scheduledEvent,
      groups
    );


    // =====================================================
    // RETURN EVENT CONTEXT
    // =====================================================

    return {
      organization,
      team,

      academicTerm,
      workingTerm,

      localDate,

      roster,
      currentRoster,

      groups,
      activeGroups,
      inactiveGroups,
      schedulableGroups,

      scheduledEvent,
      event,

      permissions,
    };
  }
);


// =========================================================
// GET ATHLETE SCHEDULED EVENTS
// =========================================================

export const getSynQAthleteScheduledEvents =
  cache(
    async (
      teamAthleteId: string,
      referenceDate?: string
    ) => {
      const context =
        await getSynQScheduledEvents(
          referenceDate
        );

      const athlete = context.roster.find(
        (athlete) =>
          athlete.id === teamAthleteId
      );

      if (!athlete) {
        notFound();
      }

      const events = context.events.filter(
        (event) =>
          event.athletes.some(
            (participant) =>
              participant.id === teamAthleteId
          )
      );

      return {
        organization: context.organization,
        team: context.team,

        academicTerm: context.academicTerm,
        workingTerm: context.workingTerm,

        localDate: context.localDate,
        selectedDate: context.selectedDate,

        week: context.week,
        dateRange: context.dateRange,

        athlete,
        events,

        summary:
          getScheduledEventSummary(events),

        permissions: context.permissions,
      };
    }
  );


// =========================================================
// GROUP SCHEDULED EVENTS BY PRACTICE GROUP
// =========================================================

export function groupScheduledEventsByPracticeGroup(
  events: readonly ResolvedScheduledEvent[]
): Map<string, ResolvedScheduledEvent[]> {
  const eventsByGroup =
    new Map<string, ResolvedScheduledEvent[]>();

  for (const event of events) {
    const uniqueGroupIds = new Set(
      event.practiceGroupIds
    );

    for (const groupId of uniqueGroupIds) {
      const existing =
        eventsByGroup.get(groupId) ?? [];

      existing.push(event);

      eventsByGroup.set(
        groupId,
        existing
      );
    }
  }

  return eventsByGroup;
}


// =========================================================
// INFERRED CONTEXT TYPES
// =========================================================

export type SynQScheduledEventsContext =
  Awaited<
    ReturnType<
      typeof getSynQScheduledEvents
    >
  >;

export type SynQScheduledEventContext =
  Awaited<
    ReturnType<
      typeof getSynQScheduledEvent
    >
  >;

export type SynQAthleteScheduledEventsContext =
  Awaited<
    ReturnType<
      typeof getSynQAthleteScheduledEvents
    >
  >;