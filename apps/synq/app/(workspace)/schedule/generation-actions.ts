
"use server";

import { z } from "zod";

import {
  requireSynQWorkspace,
} from "@/lib/workspace";

import {
  getSynQSchedulingConflictContext,
  type SchedulingConflictCoverage,
} from "@/lib/scheduling-conflict-context";

import {
  getSynQSchedulingRequirements,
} from "@/lib/scheduling-requirements";

import {
  isValidSchedulingDate,
} from "@/lib/scheduling-conflicts";

import {
  generateAutomaticSchedule,
  type AutomaticSchedulingResult,
} from "@/lib/automatic-scheduling-engine";


// =========================================================
// VALIDATION
// =========================================================

const generateScheduleSchema = z.object({
  teamId: z.string().uuid(
    "Invalid team ID."
  ),

  referenceDate: z.string().refine(
    isValidSchedulingDate,
    {
      message: "Invalid scheduling date.",
    }
  ),
});


// =========================================================
// ACTION INPUT
// =========================================================

export type GenerateScheduleInput = {
  teamId: string;

  referenceDate: string;
};


// =========================================================
// GENERATION WARNING
// =========================================================

export type ScheduleGenerationWarning = {
  code:
    | "no_academic_coverage"
    | "partial_academic_coverage"
    | "no_academic_meetings"
    | "no_availability_rules"
    | "existing_events"
    | "unscheduled_sessions"
    | "soft_conflicts";

  message: string;
};


// =========================================================
// GENERATION PREVIEW
// =========================================================

export type ScheduleGenerationPreview = {
  generation: AutomaticSchedulingResult;

  generatedAt: string;

  coverage: SchedulingConflictCoverage;

  existingEventCount: number;

  warnings: ScheduleGenerationWarning[];
};


// =========================================================
// ACTION RESULT
// =========================================================

export type GenerateScheduleActionResult =
  | {
      success: true;

      preview: ScheduleGenerationPreview;
    }
  | {
      success: false;

      error: string;
    };


// =========================================================
// GENERATION WARNINGS
// =========================================================

function buildGenerationWarnings(
  generation: AutomaticSchedulingResult,

  coverage: SchedulingConflictCoverage,

  existingEventCount: number
): ScheduleGenerationWarning[] {
  const warnings: ScheduleGenerationWarning[] = [];

  if (coverage.daysWithAcademicTerms === 0) {
    warnings.push({
      code: "no_academic_coverage",

      message:
        "No academic terms cover the selected week. " +
        "Class conflicts cannot be evaluated for dates " +
        "without academic coverage.",
    });
  } else if (
    !coverage.isFullyCoveredByAcademicTerms
  ) {
    warnings.push({
      code: "partial_academic_coverage",

      message:
        `${coverage.daysWithoutAcademicTerms} ` +
        "day(s) are outside academic term coverage.",
    });
  }

  if (
    coverage.daysWithAcademicTerms > 0 &&
    !coverage.hasAcademicMeetings
  ) {
    warnings.push({
      code: "no_academic_meetings",

      message:
        "No class meetings were found for the selected " +
        "week. Verify that athlete class schedules " +
        "have been entered.",
    });
  }

  if (!coverage.hasAvailabilityRules) {
    warnings.push({
      code: "no_availability_rules",

      message:
        "No active athlete availability rules were " +
        "found for the selected week.",
    });
  }

  if (existingEventCount > 0) {
    warnings.push({
      code: "existing_events",

      message:
        `${existingEventCount} existing calendar ` +
        "event(s) were treated as fixed commitments. " +
        "Existing events do not count toward recurring " +
        "scheduling requirements.",
    });
  }

  if (
    generation.summary.unscheduledSessions > 0
  ) {
    warnings.push({
      code: "unscheduled_sessions",

      message:
        `${generation.summary.unscheduledSessions} ` +
        "requested session(s) could not be scheduled " +
        "under the current constraints.",
    });
  }

  if (
    generation.summary.sessionsWithSoftConflicts > 0
  ) {
    warnings.push({
      code: "soft_conflicts",

      message:
        `${generation.summary.sessionsWithSoftConflicts} ` +
        "generated session(s) overlap athlete " +
        "avoid preferences.",
    });
  }

  return warnings;
}


// =========================================================
// GENERATE WEEKLY SCHEDULE
// =========================================================

export async function generateWeeklySchedule(
  input: GenerateScheduleInput
): Promise<GenerateScheduleActionResult> {
  // Validate client input.

  const parsed =
    generateScheduleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid schedule generation request.",
    };
  }

  const {
    teamId,
    referenceDate,
  } = parsed.data;


  // =======================================================
  // AUTHENTICATED WORKSPACE
  // =======================================================

  const workspace =
    await requireSynQWorkspace();

  if (workspace.activeTeam.id !== teamId) {
    return {
      success: false,

      error:
        "You cannot generate a schedule " +
        "for another team.",
    };
  }

  try {
    // =====================================================
    // RETRIEVE SCHEDULING DATA
    // =====================================================

    const [
      conflictContext,
      requirementContext,
    ] = await Promise.all([
      getSynQSchedulingConflictContext(
        referenceDate
      ),

      getSynQSchedulingRequirements(),
    ]);


    // =====================================================
    // VERIFY TEAM AND ORGANIZATION SCOPE
    // =====================================================

    if (
      conflictContext.team.id !== teamId ||

      requirementContext.team.id !== teamId ||

      conflictContext.organization.id !==
        workspace.activeOrganization.id ||

      requirementContext.organization.id !==
        workspace.activeOrganization.id
    ) {
      return {
        success: false,

        error:
          "The scheduling data does not belong " +
          "to the active workspace.",
      };
    }


    // =====================================================
    // VERIFY PERMISSIONS
    // =====================================================

    if (
      !conflictContext.conflictPermissions.canEvaluate ||

      !conflictContext.conflictPermissions.canManage ||

      !requirementContext.permissions.canView
    ) {
      return {
        success: false,

        error:
          "You do not have permission to " +
          "generate schedules for this team.",
      };
    }


    // =====================================================
    // VERIFY SCHEDULING PREREQUISITES
    // =====================================================

    if (
      !conflictContext.coverage.hasCurrentAthletes
    ) {
      return {
        success: false,

        error:
          "Add athletes to the team roster " +
          "before generating a schedule.",
      };
    }

    if (
      !conflictContext.coverage.hasSchedulableGroups
    ) {
      return {
        success: false,

        error:
          "Create at least one active practice " +
          "group containing athletes.",
      };
    }

    if (
      requirementContext.activeRequirements.length === 0
    ) {
      return {
        success: false,

        error:
          "Create at least one active scheduling " +
          "requirement before generating a schedule.",
      };
    }

    if (
      requirementContext.schedulableRequirements.length === 0
    ) {
      return {
        success: false,

        error:
          "None of the active scheduling requirements " +
          "are eligible for generation. Review their " +
          "practice groups and constraints.",
      };
    }


    // =====================================================
    // GENERATE PROPOSED SCHEDULE
    // =====================================================

    const generation =
      generateAutomaticSchedule({
        engine:
          conflictContext.engine,

        requirements:
          requirementContext.requirements,
      });


    // =====================================================
    // BUILD GENERATION PREVIEW
    // =====================================================

    const existingEventCount =
      conflictContext.events.length;

    const warnings =
      buildGenerationWarnings(
        generation,

        conflictContext.coverage,

        existingEventCount
      );

    const preview: ScheduleGenerationPreview = {
      generation,

      generatedAt:
        new Date().toISOString(),

      coverage:
        conflictContext.coverage,

      existingEventCount,

      warnings,
    };


    // =====================================================
    // RETURN WITHOUT SAVING
    // =====================================================

    return {
      success: true,

      preview,
    };
  } catch (error) {
    console.error(
      "Automatic schedule generation failed:",
      error
    );

    return {
      success: false,

      error:
        "Unable to generate the weekly schedule. " +
        "Please verify your scheduling data " +
        "and try again.",
    };
  }
}
