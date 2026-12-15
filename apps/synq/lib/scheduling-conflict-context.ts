import "server-only";

import { cache } from "react";

import {
  notFound,
} from "next/navigation";

import {
  getAcademicTerms,
} from "@repo/supabase/queries/academic-terms";

import {
  canAccessClassSchedules,
} from "@repo/supabase/queries/class-schedules";

import {
  getActiveTeamAvailability,
  canAccessAthleteAvailability,
} from "@repo/supabase/queries/athlete-availability";

import type {
  CreateScheduledEventInput,
} from "@repo/supabase/types/scheduled-events";

import {
  getSynQScheduledEvents,
} from "./scheduled-events";

import {
  getCalendarWeek,
} from "./weekly-calendar";

import {
  isValidSchedulingDate,
} from "./scheduling-conflicts";

import {
  getSchedulingAcademicCommitments,
} from "./scheduling-academic-commitments";

import {
  buildSchedulingConflictEngine,
  evaluateScheduledEventInput,
  evaluateExistingSchedulingCandidate,
  evaluateWeeklySchedulingConflicts,
  type UnifiedSchedulingConflictEvaluation,
} from "./scheduling-conflict-engine";


// =========================================================
// CONFLICT PERMISSIONS
// =========================================================

export type SchedulingConflictPermissions = {
  canView: boolean;

  canEvaluate: boolean;

  canManage: boolean;

  canAccessAcademicCommitments: boolean;

  canAccessAvailabilityCommitments: boolean;
};


// =========================================================
// ACADEMIC COVERAGE
// =========================================================

export type SchedulingAcademicCoverage = {
  date: string;

  academicTermIds: string[];

  academicTermNames: string[];

  hasAcademicTerm: boolean;
};


// =========================================================
// CONFLICT EVALUATION COVERAGE
// =========================================================

export type SchedulingConflictCoverage = {
  academic: SchedulingAcademicCoverage[];

  hasAcademicTerms: boolean;

  hasAcademicMeetings: boolean;

  hasAvailabilityRules: boolean;

  hasScheduledEvents: boolean;

  hasCurrentAthletes: boolean;

  hasSchedulableGroups: boolean;

  daysWithAcademicTerms: number;

  daysWithoutAcademicTerms: number;

  isFullyCoveredByAcademicTerms: boolean;
};


// =========================================================
// VALIDATE REQUESTED DATE
// =========================================================

function assertValidConflictReferenceDate(
  referenceDate?: string
): void {
  if (
    referenceDate !== undefined &&

    !isValidSchedulingDate(
      referenceDate
    )
  ) {
    throw new Error(
      "Invalid conflict evaluation date."
    );
  }
}


// =========================================================
// GET SERVER-SIDE CONFLICT CONTEXT
// =========================================================

export const getSynQSchedulingConflictContext =
  cache(
    async (
      referenceDate?: string
    ) => {
      assertValidConflictReferenceDate(
        referenceDate
      );

      // Reuse the existing authenticated
      // scheduling workspace.

      const scheduleContext =
        await getSynQScheduledEvents(
          referenceDate
        );

      const {
        organization,

        team,

        localDate,

        dateRange,

        currentRoster,

        groups,

        events,

        permissions:
          schedulePermissions,
      } = scheduleContext;

      // Verify access to all commitment
      // sources before retrieving data.

      const [
        canAccessAcademicCommitments,

        canAccessAvailabilityCommitments,
      ] = await Promise.all([
        canAccessClassSchedules(
          team.id
        ),

        canAccessAthleteAvailability(
          team.id
        ),
      ]);

      const canEvaluate =
        schedulePermissions.canView &&

        canAccessAcademicCommitments &&

        canAccessAvailabilityCommitments;

      const permissions:
        SchedulingConflictPermissions = {
          canView:
            canEvaluate,

          canEvaluate,

          canManage:
            canEvaluate &&
            schedulePermissions.canManage,

          canAccessAcademicCommitments,

          canAccessAvailabilityCommitments,
        };

      // Never return a partial evaluation
      // when commitment access is denied.

      if (!permissions.canEvaluate) {
        notFound();
      }

      // Retrieve every academic term,
      // including archived terms.

      const [
        academicTerms,

        availabilityRules,
      ] = await Promise.all([
        getAcademicTerms(
          organization.id,

          organization.timezone
        ),

        getActiveTeamAvailability(
          team.id,

          organization.id,

          dateRange
        ),
      ]);

      const currentAthleteIds =
        new Set(
          currentRoster.map(
            (athlete) => athlete.id
          )
        );

      // Restrict availability to current
      // athletes and relevant active rules.

      const availability =
        availabilityRules.filter(
          (rule) =>
            rule.teamId === team.id &&

            rule.organizationId ===
              organization.id &&

            rule.isActive &&

            currentAthleteIds.has(
              rule.teamAthleteId
            ) &&

            rule.effectiveStartDate <=
              dateRange.endDate &&

            rule.effectiveEndDate >=
              dateRange.startDate
        );

      // Retrieve academic commitments
      // across all relevant academic terms.

      const academicCommitments =
        await getSchedulingAcademicCommitments({
          teamId:
            team.id,

          organizationId:
            organization.id,

          academicTerms,

          dateRange,

          teamAthleteIds: [
            ...currentAthleteIds,
          ],
        });

      // The conflict engine must evaluate
      // every day of the scheduling week.
      //
      // Academic meetings have already
      // been clipped to their actual term
      // and effective date ranges.

      const week =
        getCalendarWeek(
          dateRange.startDate,

          localDate,

          dateRange.startDate,

          dateRange.endDate
        );

      // Initialize the reusable unified
      // conflict detection engine.

      const engine =
        buildSchedulingConflictEngine({
          teamId:
            team.id,

          organizationId:
            organization.id,

          week,

          athletes:
            currentRoster,

          groups,

          meetings:
            academicCommitments.meetings,

          availability,

          events,
        });

      // Track actual academic term coverage
      // independently of the calendar's
      // unrestricted scheduling dates.

      const academicCoverage:
        SchedulingAcademicCoverage[] =
          week.days.map(
            (day) => {
              const applicableTerms =
                academicCommitments
                  .academicTerms
                  .filter(
                    (term) =>
                      term.startDate <=
                        day.date &&

                      term.endDate >=
                        day.date
                  );

              return {
                date:
                  day.date,

                academicTermIds:
                  applicableTerms.map(
                    (term) => term.id
                  ),

                academicTermNames:
                  applicableTerms.map(
                    (term) => term.name
                  ),

                hasAcademicTerm:
                  applicableTerms.length > 0,
              };
            }
          );

      const daysWithAcademicTerms =
        academicCoverage.filter(
          (day) =>
            day.hasAcademicTerm
        ).length;

      const daysWithoutAcademicTerms =
        academicCoverage.length -
        daysWithAcademicTerms;

      const coverage:
        SchedulingConflictCoverage = {
          academic:
            academicCoverage,

          hasAcademicTerms:
            academicCommitments
              .hasAcademicTerms,

          hasAcademicMeetings:
            academicCommitments
              .hasMeetings,

          hasAvailabilityRules:
            availability.length > 0,

          hasScheduledEvents:
            events.length > 0,

          hasCurrentAthletes:
            currentRoster.length > 0,

          hasSchedulableGroups:
            scheduleContext
              .hasSchedulableGroups,

          daysWithAcademicTerms,

          daysWithoutAcademicTerms,

          isFullyCoveredByAcademicTerms:
            academicCoverage.length > 0 &&

            daysWithoutAcademicTerms === 0,
        };

      return {
        ...scheduleContext,

        week,

        academicTerms,

        relevantAcademicTerms:
          academicCommitments.academicTerms,

        academicCommitments,

        availability,

        engine,

        coverage,

        conflictPermissions:
          permissions,
      };
    }
  );


// =========================================================
// INFERRED CONTEXT TYPE
// =========================================================

export type SynQSchedulingConflictContext =
  Awaited<
    ReturnType<
      typeof getSynQSchedulingConflictContext
    >
  >;


// =========================================================
// GET DAILY ACADEMIC COVERAGE
// =========================================================

export function getSchedulingConflictDateCoverage(
  context: SynQSchedulingConflictContext,
  date: string
): SchedulingAcademicCoverage {
  const coverage =
    context.coverage.academic.find(
      (day) =>
        day.date === date
    );

  if (!coverage) {
    throw new Error(
      "The requested date is outside " +
      "the conflict evaluation week."
    );
  }

  return coverage;
}


// =========================================================
// EVALUATE PROPOSED SCHEDULED EVENT
// =========================================================

export async function evaluateSynQScheduledEventInput(
  teamId: string,
  input: CreateScheduledEventInput,
  excludedScheduledEventId?: string
) {
  assertValidConflictReferenceDate(
    input.eventDate
  );

  const context =
    await getSynQSchedulingConflictContext(
      input.eventDate
    );

  // Prevent evaluating a different team
  // through manipulated client input.

  if (context.team.id !== teamId) {
    notFound();
  }

  if (
    !context.conflictPermissions.canManage
  ) {
    notFound();
  }

  // When editing, verify the excluded event
  // belongs to the authenticated workspace.
  //
  // The original event may be in another
  // week if its date is being changed.

  if (excludedScheduledEventId) {
    const {
      getSynQScheduledEvent,
    } = await import(
      "./scheduled-events"
    );

    const existingEvent =
      await getSynQScheduledEvent(
        excludedScheduledEventId
      );

    if (
      existingEvent.team.id !==
        context.team.id ||

      existingEvent.organization.id !==
        context.organization.id
    ) {
      notFound();
    }
  }

  const evaluation =
    evaluateScheduledEventInput(
      context.engine,

      input,

      excludedScheduledEventId
    );

  const academicCoverage =
    getSchedulingConflictDateCoverage(
      context,

      input.eventDate
    );

  return {
    teamId:
      context.team.id,

    organizationId:
      context.organization.id,

    dateRange:
      context.dateRange,

    academicCoverage,

    evaluation,
  };
}


// =========================================================
// EVALUATE EXISTING SCHEDULED EVENT
// =========================================================

export const getSynQScheduledEventConflictEvaluation =
  cache(
    async (
      scheduledEventId: string
    ) => {
      const {
        getSynQScheduledEvent,
      } = await import(
        "./scheduled-events"
      );

      const eventContext =
        await getSynQScheduledEvent(
          scheduledEventId
        );

      const context =
        await getSynQSchedulingConflictContext(
          eventContext.event.eventDate
        );

      if (
        context.team.id !==
          eventContext.team.id ||

        context.organization.id !==
          eventContext.organization.id
      ) {
        notFound();
      }

      const event =
        context.events.find(
          (item) =>
            item.id === scheduledEventId
        );

      if (!event) {
        notFound();
      }

      const evaluation =
        evaluateExistingSchedulingCandidate(
          context.engine,

          event
        );

      const academicCoverage =
        getSchedulingConflictDateCoverage(
          context,

          event.eventDate
        );

      return {
        organization:
          context.organization,

        team:
          context.team,

        event,

        dateRange:
          context.dateRange,

        academicCoverage,

        evaluation,

        permissions:
          context.conflictPermissions,
      };
    }
  );


// =========================================================
// EVALUATE ENTIRE WEEKLY SCHEDULE
// =========================================================

export const getSynQWeeklySchedulingConflictEvaluation =
  cache(
    async (
      referenceDate?: string
    ) => {
      const context =
        await getSynQSchedulingConflictContext(
          referenceDate
        );

      const weeklyEvaluation =
        evaluateWeeklySchedulingConflicts(
          context.engine
        );

      return {
        organization:
          context.organization,

        team:
          context.team,

        academicTerm:
          context.academicTerm,

        relevantAcademicTerms:
          context.relevantAcademicTerms,

        localDate:
          context.localDate,

        selectedDate:
          context.selectedDate,

        week:
          context.week,

        dateRange:
          context.dateRange,

        coverage:
          context.coverage,

        events:
          context.events,

        evaluations:
          weeklyEvaluation.evaluations,

        evaluationsByEventId:
          weeklyEvaluation
            .evaluationsByEventId,

        summary:
          weeklyEvaluation.summary,

        permissions:
          context.conflictPermissions,
      };
    }
  );


// =========================================================
// GET EVENT EVALUATION FROM WEEKLY RESULTS
// =========================================================

export function getWeeklyEventConflictEvaluation(
  evaluationsByEventId: ReadonlyMap<
    string,
    UnifiedSchedulingConflictEvaluation
  >,

  scheduledEventId: string
): UnifiedSchedulingConflictEvaluation | null {
  return (
    evaluationsByEventId.get(
      scheduledEventId
    ) ?? null
  );
}


// =========================================================
// INFERRED RESULT TYPES
// =========================================================

export type SynQScheduledEventInputEvaluation =
  Awaited<
    ReturnType<
      typeof evaluateSynQScheduledEventInput
    >
  >;


export type SynQScheduledEventConflictEvaluation =
  Awaited<
    ReturnType<
      typeof getSynQScheduledEventConflictEvaluation
    >
  >;


export type SynQWeeklySchedulingConflictEvaluation =
  Awaited<
    ReturnType<
      typeof getSynQWeeklySchedulingConflictEvaluation
    >
  >;