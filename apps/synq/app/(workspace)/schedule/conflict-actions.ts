"use server";

import { z } from "zod";

import {
  canManageScheduledEvents,
} from "@repo/supabase/queries/scheduled-events";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  scheduledEventTimeToSeconds,
  DEFAULT_SCHEDULED_EVENT_TYPE,
  type CreateScheduledEventInput,
} from "@repo/supabase/types/scheduled-events";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  scheduledEventIdSchema,
  scheduledEventDateSchema,
  scheduledEventTimeSchema,
  scheduledEventPracticeGroupIdsSchema,
} from "../../../lib/scheduled-event-validation";

import {
  evaluateSynQScheduledEventInput,
} from "../../../lib/scheduling-conflict-context";

import type {
  SchedulingConflict,
} from "../../../lib/scheduling-conflicts";

import type {
  SchedulingConflictPreview,
  SchedulingConflictPreviewInput,
  SchedulingConflictPreviewItem,
  SchedulingConflictPreviewAthlete,
  SchedulingConflictPreviewActionResult,
} from "../../../lib/scheduling-conflict-preview";


// =========================================================
// TEAM ID VALIDATION
// =========================================================

const teamIdSchema = z
  .string()
  .uuid("Invalid team ID.");


// =========================================================
// PREVIEW REQUEST VALIDATION
// =========================================================

const conflictPreviewInputSchema = z
  .object({
    eventDate: scheduledEventDateSchema,

    startTime: scheduledEventTimeSchema,

    endTime: scheduledEventTimeSchema,

    practiceGroupIds:
      scheduledEventPracticeGroupIdsSchema,

    scheduledEventId:
      scheduledEventIdSchema.optional(),
  })
  .refine(
    (input) =>
      scheduledEventTimeToSeconds(input.endTime) >
      scheduledEventTimeToSeconds(input.startTime),
    {
      message: "End time must be after start time.",

      path: ["endTime"],
    }
  );

const conflictPreviewRequestSchema = z.object({
  teamId: teamIdSchema,

  input: conflictPreviewInputSchema,
});


// =========================================================
// SERIALIZE ATHLETE
// =========================================================

function serializePreviewAthlete(
  athlete: RosterAthlete
): SchedulingConflictPreviewAthlete {
  return {
    id: athlete.id,

    displayName: athlete.displayName,

    jerseyNumber:
      athlete.jerseyNumber == null
        ? null
        : String(athlete.jerseyNumber),
  };
}


// =========================================================
// SERIALIZE CONFLICT
// =========================================================

function serializePreviewConflict(
  conflict: SchedulingConflict
): SchedulingConflictPreviewItem {
  return {
    id: conflict.id,

    type: conflict.type,

    severity: conflict.severity,

    athlete: serializePreviewAthlete(
      conflict.athlete
    ),

    sourceId: conflict.source.id,

    sourceTitle: conflict.source.title,

    sourceDate: conflict.source.date,

    sourceStartMinute:
      conflict.source.startMinute,

    sourceEndMinute:
      conflict.source.endMinute,

    sourceLocation:
      conflict.source.location,

    isAllDay:
      conflict.source.isAllDay,

    priority:
      conflict.source.priority,

    overlapStartMinute:
      conflict.overlapStartMinute,

    overlapEndMinute:
      conflict.overlapEndMinute,

    overlapMinutes:
      conflict.overlapMinutes,

    message:
      conflict.message,
  };
}


// =========================================================
// EVALUATE SCHEDULING CONFLICTS
// =========================================================

export async function previewScheduledEventConflicts(
  teamId: string,
  input: SchedulingConflictPreviewInput
): Promise<SchedulingConflictPreviewActionResult> {
  const parsed =
    conflictPreviewRequestSchema.safeParse({
      teamId,
      input,
    });

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid conflict preview request.",
    };
  }

  const values = parsed.data.input;

  const validatedTeamId = parsed.data.teamId;

  const workspace =
    await requireSynQWorkspace();

  if (
    workspace.activeTeam.id !== validatedTeamId
  ) {
    return {
      success: false,

      error:
        "You do not have access to this team.",
    };
  }

  try {
    // Verify scheduling management access.

    const canManage =
      await canManageScheduledEvents(
        validatedTeamId
      );

    if (!canManage) {
      return {
        success: false,

        error:
          "You do not have permission to " +
          "evaluate scheduling conflicts.",
      };
    }

    // Verify ownership of an existing event
    // before excluding it from evaluation.

    if (values.scheduledEventId) {
      const {
        data: existingEvent,
        error: existingEventError,
      } = await workspace.supabase
        .schema("synq")
        .from("scheduled_events")
        .select("id")
        .eq("id", values.scheduledEventId)
        .eq("team_id", validatedTeamId)
        .eq(
          "organization_id",
          workspace.activeOrganization.id
        )
        .maybeSingle();

      if (existingEventError) {
        throw existingEventError;
      }

      if (!existingEvent) {
        return {
          success: false,

          error:
            "The scheduled event could not be found.",
        };
      }
    }

    // Construct a temporary scheduling candidate.

    const eventInput: CreateScheduledEventInput = {
      title: "Scheduling preview",

      eventType: DEFAULT_SCHEDULED_EVENT_TYPE,

      eventDate: values.eventDate,

      startTime: values.startTime,

      endTime: values.endTime,

      practiceGroupIds: [
        ...values.practiceGroupIds,
      ],

      location: "",

      notes: "",
    };

    // Evaluate using authoritative server-side data.

    const result =
      await evaluateSynQScheduledEventInput(
        validatedTeamId,
        eventInput,
        values.scheduledEventId
      );

    const {
      evaluation,
      academicCoverage,
    } = result;

    // Serialize the evaluation for the frontend.

    const preview: SchedulingConflictPreview = {
      teamId: result.teamId,

      eventDate: evaluation.candidate.date,

      startMinute:
        evaluation.candidate.startMinute,

      endMinute:
        evaluation.candidate.endMinute,

      practiceGroupIds: [
        ...evaluation.candidate.practiceGroupIds,
      ],

      summary: {
        ...evaluation.summary,
      },

      conflicts:
        evaluation.conflicts.map(
          serializePreviewConflict
        ),

      athleteResults:
        evaluation.athleteResults.map(
          (athleteResult) => ({
            athlete:
              serializePreviewAthlete(
                athleteResult.athlete
              ),

            conflicts:
              athleteResult.conflicts.map(
                serializePreviewConflict
              ),

            hardConflictCount:
              athleteResult.hardConflicts.length,

            softConflictCount:
              athleteResult.softConflicts.length,

            hasHardConflict:
              athleteResult.hasHardConflict,

            hasSoftConflict:
              athleteResult.hasSoftConflict,

            hasPreferredTime:
              athleteResult.preferenceScore > 0,

            isUnblocked:
              athleteResult.isUnblocked,

            preferenceScore:
              athleteResult.preferenceScore,
          })
        ),

      participantWarnings: {
        inactiveGroupIds: [
          ...evaluation.participants.inactiveGroupIds,
        ],

        unresolvedGroupIds: [
          ...evaluation.participants.unresolvedGroupIds,
        ],

        unresolvedAthleteIds: [
          ...evaluation.participants.unresolvedAthleteIds,
        ],

        emptyGroupIds: [
          ...evaluation.participants.emptyGroupIds,
        ],

        hasParticipants:
          evaluation.participants.hasParticipants,

        isValid:
          evaluation.participants.isValid,

        hasWarnings:
          evaluation.hasParticipantWarnings,
      },

      academicCoverage: {
        date: academicCoverage.date,

        academicTermIds: [
          ...academicCoverage.academicTermIds,
        ],

        academicTermNames: [
          ...academicCoverage.academicTermNames,
        ],

        hasAcademicTerm:
          academicCoverage.hasAcademicTerm,
      },

      preferredAthleteCount:
        evaluation.preferredAthleteCount,

      preferenceScore:
        evaluation.preferenceScore,

      isEligibleForAutomaticScheduling:
        evaluation.isEligibleForAutomaticScheduling,
    };

    return {
      success: true,
      preview,
    };
  } catch (error) {
    console.error(
      "[SynQ] Conflict preview failed.",
      error
    );

    return {
      success: false,

      error:
        "Unable to evaluate scheduling " +
        "conflicts. Please try again.",
    };
  }
}