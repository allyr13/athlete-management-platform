"use server";

import { revalidatePath } from "next/cache";

import {
  canManageClassSchedules,
  getAthleteClass,
} from "@repo/supabase/queries/class-schedules";

import {
  getRosterAthlete,
} from "@repo/supabase/queries/athletes";

import {
  toClassMeetingPayloads,
} from "@repo/supabase/types/class-schedules";

import type {
  CreateAthleteClassInput,
  UpdateAthleteClassInput,
} from "@repo/supabase/types/class-schedules";

import {
  getSynQSchedulingWorkspace,
} from "../../../lib/working-academic-term";

import {
  createAthleteClassSchema,
  updateAthleteClassSchema,
  deleteAthleteClassSchema,
  validateClassTermBoundaries,
} from "../../../lib/class-schedule-validation";


// =========================================================
// ACTION RESULT TYPES
// =========================================================

export type CreateAthleteClassResult =
  | {
      success: true;
      classId: string;
    }
  | {
      success: false;
      error: string;
    };

export type UpdateAthleteClassResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

export type DeleteAthleteClassResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };


// =========================================================
// ERROR HANDLING
// =========================================================

function getClassScheduleError(
  error: unknown
): string {
  let message = "";

  if (error instanceof Error) {
    message = error.message;
  } else if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    message = error.message;
  }

  switch (message) {
    case "Authentication required":
      return (
        "Your session has expired. " +
        "Please sign in again."
      );

    case "Permission denied":
      return (
        "You do not have permission to " +
        "manage class schedules."
      );

    case "Roster membership unavailable":
      return (
        "This athlete is no longer " +
        "available in your team roster."
      );

    case "Athlete is not on the current roster":
      return (
        "New classes can only be added " +
        "for current roster athletes."
      );

    case "Academic term unavailable":
      return (
        "This academic term is no " +
        "longer available."
      );

    case "Archived academic terms cannot be modified":
      return (
        "Classes in archived academic " +
        "terms cannot be modified."
      );

    case "Athlete class unavailable":
      return (
        "This class is no longer " +
        "available."
      );

    case "Invalid course name":
      return "Enter a valid course name.";

    case "Course code is too long":
      return (
        "Course code cannot exceed " +
        "50 characters."
      );

    case "Invalid course delivery mode":
      return (
        "Select a valid course " +
        "delivery mode."
      );

    case "Course notes are too long":
      return (
        "Course notes cannot exceed " +
        "2,000 characters."
      );

    case "Invalid class meetings":
    case "Invalid class meeting":
    case "Invalid class meeting values":
      return (
        "One or more class meetings " +
        "contain invalid information."
      );

    case "Too many class meetings":
      return (
        "A course cannot have more " +
        "than 100 meetings."
      );

    case "Asynchronous courses cannot have fixed meetings":
      return (
        "Asynchronous courses cannot " +
        "have fixed meetings."
      );

    case "At least one class meeting is required":
      return (
        "At least one class meeting " +
        "is required."
      );

    case "Invalid class meeting type":
      return (
        "Select a valid class meeting type."
      );

    case "Invalid class meeting weekday":
      return (
        "Select a valid meeting weekday."
      );

    case "Invalid class meeting times":
      return (
        "Meeting end time must be " +
        "after its start time."
      );

    case "Invalid class meeting dates":
      return (
        "Enter valid class meeting dates."
      );

    case "Class meeting dates must fall within the academic term":
      return (
        "Class meeting dates must fall " +
        "within the selected academic term."
      );

    case "Class meeting has no occurrence within its effective dates":
      return (
        "A meeting's selected weekday " +
        "does not occur within its " +
        "effective date range."
      );

    case "Class meeting location is too long":
      return (
        "Meeting location cannot exceed " +
        "150 characters."
      );

    case "Duplicate class meetings are not allowed":
      return (
        "Duplicate class meetings " +
        "are not allowed."
      );

    default:
      return (
        "Unable to save class schedule " +
        "changes. Please try again."
      );
  }
}


// =========================================================
// WORKSPACE TYPE
// =========================================================

type SchedulingWorkspace =
  Awaited<
    ReturnType<
      typeof getSynQSchedulingWorkspace
    >
  >;


// =========================================================
// WORKSPACE VALIDATION
// =========================================================

async function validateClassScheduleWorkspace(
  workspace: SchedulingWorkspace,
  teamId: string,
  academicTermId: string
): Promise<string | null> {
  if (
    workspace.activeTeam.id !== teamId
  ) {
    return (
      "Your active team has changed. " +
      "Refresh the page and try again."
    );
  }

  if (!workspace.permissions.canAccess) {
    return (
      "You do not have access to " +
      "this SynQ workspace."
    );
  }

  if (
    !workspace.academicTerm ||
    !workspace.academicTermId
  ) {
    return (
      "Select a working academic term " +
      "before managing class schedules."
    );
  }

  if (
    workspace.academicTermId !==
    academicTermId
  ) {
    return (
      "The working academic term has " +
      "changed. Refresh the page and " +
      "try again."
    );
  }

  if (workspace.academicTerm.isArchived) {
    return (
      "Classes in archived academic " +
      "terms cannot be modified."
    );
  }

  const canManage =
    await canManageClassSchedules(
      workspace.activeTeam.id
    );

  if (!canManage) {
    return (
      "You do not have permission to " +
      "manage class schedules."
    );
  }

  return null;
}


// =========================================================
// CACHE REVALIDATION
// =========================================================

function revalidateClassSchedulePages(
  teamAthleteId: string
): void {
  revalidatePath("/class-schedules");

  revalidatePath(
    `/class-schedules/${teamAthleteId}`
  );

  revalidatePath("/roster");

  revalidatePath(
    `/roster/${teamAthleteId}`
  );

  revalidatePath("/dashboard");

  revalidatePath("/availability");

  revalidatePath("/schedule");
}


// =========================================================
// CREATE ATHLETE CLASS
// =========================================================

export async function createAthleteClass(
  teamId: string,
  input: CreateAthleteClassInput
): Promise<CreateAthleteClassResult> {
  const parsed =
    createAthleteClassSchema.safeParse(
      input
    );

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid class information.",
    };
  }

  const workspace =
    await getSynQSchedulingWorkspace();

  try {
    const values = parsed.data;

    const workspaceError =
      await validateClassScheduleWorkspace(
        workspace,
        teamId,
        values.academicTermId
      );

    if (workspaceError) {
      return {
        success: false,
        error: workspaceError,
      };
    }

    const academicTerm =
      workspace.academicTerm;

    if (!academicTerm) {
      return {
        success: false,
        error:
          "Select a working academic term.",
      };
    }


    // Verify athlete belongs to the
    // active team.

    const athlete = await getRosterAthlete(
      workspace.activeTeam.id,
      values.teamAthleteId
    );

    if (
      !athlete ||
      athlete.organizationId !==
        workspace.activeOrganization.id
    ) {
      return {
        success: false,
        error:
          "This athlete is unavailable.",
      };
    }


    // New classes require a current
    // roster membership.

    const isCurrentRosterAthlete =
      athlete.isAthleteActive &&
      (
        athlete.rosterStatus === "active" ||
        athlete.rosterStatus === "inactive" ||
        athlete.rosterStatus === "redshirt"
      );

    if (!isCurrentRosterAthlete) {
      return {
        success: false,

        error:
          "New classes can only be added " +
          "for current roster athletes.",
      };
    }


    // Validate academic term boundaries.

    const boundaryError =
      validateClassTermBoundaries(
        values.meetings,
        academicTerm.startDate,
        academicTerm.endDate
      );

    if (boundaryError) {
      return {
        success: false,
        error: boundaryError,
      };
    }


    // Create class and recurring meetings
    // in a single database transaction.

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc("create_athlete_class", {
          p_team_athlete_id:
            values.teamAthleteId,

          p_academic_term_id:
            values.academicTermId,

          p_course_name:
            values.courseName,

          p_course_code:
            values.courseCode,

          p_delivery_mode:
            values.deliveryMode,

          p_notes:
            values.notes,

          p_meetings:
            toClassMeetingPayloads(
              values.meetings
            ),
        });

    if (error) {
      return {
        success: false,

        error:
          getClassScheduleError(error),
      };
    }

    if (
      typeof data !== "string" ||
      !data
    ) {
      return {
        success: false,

        error:
          "Unable to create the class.",
      };
    }

    revalidateClassSchedulePages(
      values.teamAthleteId
    );

    return {
      success: true,
      classId: data,
    };
  } catch (error) {
    return {
      success: false,

      error:
        getClassScheduleError(error),
    };
  }
}


// =========================================================
// UPDATE ATHLETE CLASS
// =========================================================

export async function updateAthleteClass(
  teamId: string,
  input: UpdateAthleteClassInput
): Promise<UpdateAthleteClassResult> {
  const parsed =
    updateAthleteClassSchema.safeParse(
      input
    );

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid class information.",
    };
  }

  const workspace =
    await getSynQSchedulingWorkspace();

  try {
    const values = parsed.data;

    const workspaceError =
      await validateClassScheduleWorkspace(
        workspace,
        teamId,
        values.academicTermId
      );

    if (workspaceError) {
      return {
        success: false,
        error: workspaceError,
      };
    }

    const academicTerm =
      workspace.academicTerm;

    if (!academicTerm) {
      return {
        success: false,
        error:
          "Select a working academic term.",
      };
    }


    // Verify that the class belongs to
    // the active team and academic term.

    const existingClass =
      await getAthleteClass(
        workspace.activeTeam.id,
        workspace.activeOrganization.id,
        values.academicTermId,
        values.classId
      );

    if (!existingClass) {
      return {
        success: false,

        error:
          "This class is no longer available.",
      };
    }


    // Validate academic term boundaries.

    const boundaryError =
      validateClassTermBoundaries(
        values.meetings,
        academicTerm.startDate,
        academicTerm.endDate
      );

    if (boundaryError) {
      return {
        success: false,
        error: boundaryError,
      };
    }


    // Update class and replace its
    // recurring meeting records.

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc("update_athlete_class", {
          p_class_id:
            values.classId,

          p_academic_term_id:
            values.academicTermId,

          p_course_name:
            values.courseName,

          p_course_code:
            values.courseCode,

          p_delivery_mode:
            values.deliveryMode,

          p_notes:
            values.notes,

          p_meetings:
            toClassMeetingPayloads(
              values.meetings
            ),
        });

    if (error) {
      return {
        success: false,

        error:
          getClassScheduleError(error),
      };
    }

    if (data !== true) {
      return {
        success: false,

        error:
          "Unable to update the class.",
      };
    }

    revalidateClassSchedulePages(
      existingClass.teamAthleteId
    );

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,

      error:
        getClassScheduleError(error),
    };
  }
}


// =========================================================
// DELETE ATHLETE CLASS
// =========================================================

export async function deleteAthleteClass(
  teamId: string,
  academicTermId: string,
  classId: string
): Promise<DeleteAthleteClassResult> {
  const parsed =
    deleteAthleteClassSchema.safeParse({
      classId,
      academicTermId,
    });

  if (!parsed.success) {
    return {
      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid class information.",
    };
  }

  const workspace =
    await getSynQSchedulingWorkspace();

  try {
    const values = parsed.data;

    const workspaceError =
      await validateClassScheduleWorkspace(
        workspace,
        teamId,
        values.academicTermId
      );

    if (workspaceError) {
      return {
        success: false,
        error: workspaceError,
      };
    }


    // Verify that the class belongs to
    // the active workspace.

    const existingClass =
      await getAthleteClass(
        workspace.activeTeam.id,
        workspace.activeOrganization.id,
        values.academicTermId,
        values.classId
      );

    if (!existingClass) {
      return {
        success: false,

        error:
          "This class is no longer available.",
      };
    }


    // Delete the parent class.
    // Meeting records cascade automatically.

    const { data, error } =
      await workspace.supabase
        .schema("synq")
        .rpc("delete_athlete_class", {
          p_class_id:
            values.classId,

          p_academic_term_id:
            values.academicTermId,
        });

    if (error) {
      return {
        success: false,

        error:
          getClassScheduleError(error),
      };
    }

    if (data !== true) {
      return {
        success: false,

        error:
          "Unable to delete the class.",
      };
    }

    revalidateClassSchedulePages(
      existingClass.teamAthleteId
    );

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,

      error:
        getClassScheduleError(error),
    };
  }
}