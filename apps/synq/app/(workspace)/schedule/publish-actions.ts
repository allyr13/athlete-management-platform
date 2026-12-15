
"use server";

import { revalidatePath } from "next/cache";

import type {
  SupabaseClient,
} from "@supabase/supabase-js";

import { z } from "zod";

import {
  requireSynQWorkspace,
} from "@/lib/workspace";

import {
  isValidSchedulingDate,
} from "@/lib/scheduling-conflicts";

import {
  createScheduledEventSchema,
} from "@/lib/scheduled-event-validation";

import {
  generateWeeklySchedule,
} from "./generation-actions";


// =========================================================
// TEMPORARY RPC DATABASE TYPE
// =========================================================

type PublishingDatabase = {
  synq: {
    Tables: {};

    Views: {};

    Functions: {
      publish_generated_schedule: {
        Args: {
          p_team_id: string;

          p_organization_id: string;

          p_week_start_date: string;

          p_events: z.infer<
            typeof createScheduledEventSchema
          >[];
        };

        Returns: string[];
      };
    };

    Enums: {};

    CompositeTypes: {};
  };
};


// =========================================================
// VALIDATION
// =========================================================

const publishScheduleSchema = z.object({
  teamId: z.string().uuid(),

  weekStartDate: z.string().refine(
    isValidSchedulingDate,
    "Invalid scheduling week."
  ),

  reviewedEvents: z.array(
    createScheduledEventSchema
  ).min(1).max(500),

  acceptPartialSchedule: z.boolean(),

  acceptWarnings: z.boolean(),
});


// =========================================================
// INPUT AND RESULT TYPES
// =========================================================

export type PublishScheduleInput =
  z.infer<typeof publishScheduleSchema>;

export type PublishScheduleActionResult =
  | {
      success: true;

      eventIds: string[];

      eventCount: number;

      weekStartDate: string;
    }
  | {
      success: false;

      error: string;

      requiresRegeneration?: boolean;
    };


// =========================================================
// NORMALIZE EVENTS FOR COMPARISON
// =========================================================

function getEventSignature(
  event: z.infer<
    typeof createScheduledEventSchema
  >
): string {
  return JSON.stringify({
    title: event.title,

    eventType: event.eventType,

    eventDate: event.eventDate,

    startTime: event.startTime,

    endTime: event.endTime,

    location: event.location ?? "",

    notes: event.notes ?? "",

    practiceGroupIds: [
      ...new Set(event.practiceGroupIds),
    ].sort(),
  });
}

function getScheduleSignature(
  events: readonly z.infer<
    typeof createScheduledEventSchema
  >[]
): string {
  return JSON.stringify(
    events.map(getEventSignature).sort()
  );
}


// =========================================================
// PUBLISH WEEKLY SCHEDULE
// =========================================================

export async function publishWeeklySchedule(
  input: PublishScheduleInput
): Promise<PublishScheduleActionResult> {
  const parsed =
    publishScheduleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid publishing request.",
    };
  }

  const values = parsed.data;

  const workspace =
    await requireSynQWorkspace();

  if (
    workspace.activeTeam.id !== values.teamId
  ) {
    return {
      success: false,

      error:
        "The selected team does not match " +
        "your active workspace.",
    };
  }

  try {

    // =====================================================
    // REGENERATE USING CURRENT DATABASE DATA
    // =====================================================

    const current =
      await generateWeeklySchedule({
        teamId: values.teamId,

        referenceDate:
          values.weekStartDate,
      });

    if (!current.success) {
      return {
        success: false,

        error: current.error,

        requiresRegeneration: true,
      };
    }

    const {
      generation,
      warnings,
    } = current.preview;

    if (
      generation.weekStartDate !==
        values.weekStartDate ||

      generation.teamId !==
        workspace.activeTeam.id ||

      generation.organizationId !==
        workspace.activeOrganization.id
    ) {
      return {
        success: false,

        error:
          "The scheduling workspace has changed.",

        requiresRegeneration: true,
      };
    }


    // =====================================================
    // VALIDATE GENERATED EVENTS
    // =====================================================

    const generatedEventsResult =
      z.array(createScheduledEventSchema)
        .min(1)
        .max(500)
        .safeParse(
          generation.sessions.map(
            (session) => session.event
          )
        );

    if (!generatedEventsResult.success) {
      return {
        success: false,

        error:
          "The generated schedule contains invalid events.",

        requiresRegeneration: true,
      };
    }

    const generatedEvents =
      generatedEventsResult.data;


    // =====================================================
    // DETECT STALE PREVIEW
    // =====================================================

    const reviewedSignature =
      getScheduleSignature(
        values.reviewedEvents
      );

    const currentSignature =
      getScheduleSignature(
        generatedEvents
      );

    if (
      reviewedSignature !== currentSignature
    ) {
      return {
        success: false,

        error:
          "Scheduling data has changed since this " +
          "preview was generated. Generate a new " +
          "schedule before publishing.",

        requiresRegeneration: true,
      };
    }


    // =====================================================
    // VERIFY CONFIRMATIONS
    // =====================================================

    if (
      generation.summary.unscheduledSessions > 0 &&
      !values.acceptPartialSchedule
    ) {
      return {
        success: false,

        error:
          "Confirm that you want to publish " +
          "a partially fulfilled schedule.",
      };
    }

    if (
      warnings.length > 0 &&
      !values.acceptWarnings
    ) {
      return {
        success: false,

        error:
          "Review and acknowledge the scheduling warnings.",
      };
    }


    // =====================================================
    // ATOMIC DATABASE PUBLICATION
    // =====================================================

    const supabase =
      workspace.supabase as unknown as
        SupabaseClient<PublishingDatabase, "synq">;

    const { data, error } =
      await supabase
        .schema("synq")
        .rpc("publish_generated_schedule", {
          p_team_id:
            workspace.activeTeam.id,

          p_organization_id:
            workspace.activeOrganization.id,

          p_week_start_date:
            generation.weekStartDate,

          p_events:
            generatedEvents,
        });

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,

          error:
            "An automatic schedule has already " +
            "been published for this week.",
        };
      }

      if (error.code === "42501") {
        return {
          success: false,

          error:
            "You do not have permission to publish schedules.",
        };
      }

      console.error(
        "Schedule publishing database error:",
        error
      );

      return {
        success: false,

        error:
          "The schedule could not be published. " +
          "No partial batch will be saved.",
      };
    }

    if (
      !data ||
      data.length !== generatedEvents.length
    ) {
      return {
        success: false,

        error:
          "Publication could not be confirmed. " +
          "Check your calendar before retrying.",
      };
    }


    // =====================================================
    // REVALIDATE AFFECTED PAGES
    // =====================================================

    revalidatePath("/schedule");

    revalidatePath("/schedule/generate");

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

    return {
      success: true,

      eventIds: data,

      eventCount: data.length,

      weekStartDate:
        generation.weekStartDate,
    };

  } catch (error) {
    console.error(
      "Schedule publication failed:",
      error
    );

    return {
      success: false,

      error:
        "Unable to confirm schedule publication. " +
        "Check your calendar before retrying.",
    };
  }
}
