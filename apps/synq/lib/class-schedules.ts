import "server-only";

import { cache } from "react";

import { notFound } from "next/navigation";

import {
  getTeamClasses,
  getAthleteClassSchedule,
  getAthleteClass,
  canManageClassSchedules,
  groupClassesByAthlete,
} from "@repo/supabase/queries/class-schedules";

import {
  getTeamRoster,
  getRosterAthlete,
} from "@repo/supabase/queries/athletes";

import {
  getClassScheduleSummary,
  getClassCalendarMeetings,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteClass,
} from "@repo/supabase/types/class-schedules";

import {
  getSynQSchedulingWorkspace,
} from "./working-academic-term";


// =========================================================
// CURRENT ROSTER STATUS
// =========================================================

function isCurrentRosterStatus(
  status: string
): boolean {
  return (
    status === "active" ||
    status === "inactive" ||
    status === "redshirt"
  );
}


// =========================================================
// TEAM CLASS SCHEDULE CONTEXT
// =========================================================

export const getSynQClassSchedules = cache(
  async () => {
    const workspace =
      await getSynQSchedulingWorkspace();

    const {
      activeOrganization,
      activeTeam,
      academicTerm,
      academicTermId,
      workingTerm,
      permissions,
    } = workspace;

    const [roster, canManage] =
      await Promise.all([
        getTeamRoster(activeTeam.id),

        canManageClassSchedules(
          activeTeam.id
        ),
      ]);

    const classes: AthleteClass[] =
      academicTermId
        ? await getTeamClasses(
            activeTeam.id,
            activeOrganization.id,
            academicTermId
          )
        : [];

    const groupedClasses =
      groupClassesByAthlete(classes);

    const currentRoster = roster.filter(
      (athlete) =>
        athlete.isAthleteActive &&
        isCurrentRosterStatus(
          athlete.rosterStatus
        )
    );

    const currentRosterIds = new Set(
      currentRoster.map(
        (athlete) => athlete.id
      )
    );

    const currentRosterClasses =
      classes.filter((athleteClass) =>
        currentRosterIds.has(
          athleteClass.teamAthleteId
        )
      );

    const athletes = roster.map(
      (athlete) => {
        const athleteClasses =
          groupedClasses.get(
            athlete.id
          ) ?? [];

        return {
          ...athlete,

          classes: athleteClasses,

          classSummary:
            getClassScheduleSummary(
              athleteClasses
            ),

          hasClasses:
            athleteClasses.length > 0,

          isCurrentRosterAthlete:
            currentRosterIds.has(
              athlete.id
            ),
        };
      }
    );

    const currentAthletesWithClasses =
      currentRoster.filter(
        (athlete) =>
          (
            groupedClasses.get(
              athlete.id
            )?.length ?? 0
          ) > 0
      ).length;

    const canModify =
      permissions.canAccess &&
      canManage &&
      academicTerm !== null &&
      !academicTerm.isArchived;

    return {
      organization: activeOrganization,

      team: activeTeam,

      academicTerm,
      academicTermId,
      workingTerm,

      hasSelectedAcademicTerm:
        academicTerm !== null,

      roster,
      currentRoster,

      athletes,
      classes,
      currentRosterClasses,

      calendarMeetings:
        getClassCalendarMeetings(classes),

      currentRosterCalendarMeetings:
        getClassCalendarMeetings(
          currentRosterClasses
        ),

      summary:
        getClassScheduleSummary(classes),

      currentRosterSummary:
        getClassScheduleSummary(
          currentRosterClasses
        ),

      rosterSummary: {
        totalAthletes: roster.length,

        currentAthletes:
          currentRoster.length,

        athletesWithClasses:
          currentAthletesWithClasses,

        athletesWithoutClasses:
          currentRoster.length -
          currentAthletesWithClasses,
      },

      permissions: {
        canView:
          permissions.canAccess,

        canManage,

        canCreate: canModify,
        canEdit: canModify,
        canDelete: canModify,
      },
    };
  }
);


// =========================================================
// INDIVIDUAL ATHLETE CLASS SCHEDULE CONTEXT
// =========================================================

export const getSynQAthleteClassSchedule =
  cache(async (teamAthleteId: string) => {
    const workspace =
      await getSynQSchedulingWorkspace();

    const {
      activeOrganization,
      activeTeam,
      academicTerm,
      academicTermId,
      workingTerm,
      permissions,
    } = workspace;

    const [athlete, canManage] =
      await Promise.all([
        getRosterAthlete(
          activeTeam.id,
          teamAthleteId
        ),

        canManageClassSchedules(
          activeTeam.id
        ),
      ]);

    if (!athlete) {
      notFound();
    }

    const schedule = academicTermId
      ? await getAthleteClassSchedule(
          activeTeam.id,
          activeOrganization.id,
          teamAthleteId,
          academicTermId
        )
      : null;

    const classes =
      schedule?.classes ?? [];

    const isCurrentRosterAthlete =
      athlete.isAthleteActive &&
      isCurrentRosterStatus(
        athlete.rosterStatus
      );

    const canModify =
      permissions.canAccess &&
      canManage &&
      academicTerm !== null &&
      !academicTerm.isArchived;

    return {
      organization: activeOrganization,

      team: activeTeam,

      athlete,

      academicTerm,
      academicTermId,
      workingTerm,

      hasSelectedAcademicTerm:
        academicTerm !== null,

      isCurrentRosterAthlete,

      classes,

      calendarMeetings:
        getClassCalendarMeetings(classes),

      summary:
        getClassScheduleSummary(classes),

      permissions: {
        canView:
          permissions.canAccess,

        canManage,

        canCreate:
          canModify &&
          isCurrentRosterAthlete,

        canEdit: canModify,

        canDelete: canModify,
      },
    };
  });


// =========================================================
// INDIVIDUAL CLASS CONTEXT
// =========================================================

export const getSynQAthleteClass = cache(
  async (classId: string) => {
    const workspace =
      await getSynQSchedulingWorkspace();

    const {
      activeOrganization,
      activeTeam,
      academicTerm,
      academicTermId,
      workingTerm,
      permissions,
    } = workspace;

    if (!academicTermId || !academicTerm) {
      notFound();
    }

    const [athleteClass, canManage] =
      await Promise.all([
        getAthleteClass(
          activeTeam.id,
          activeOrganization.id,
          academicTermId,
          classId
        ),

        canManageClassSchedules(
          activeTeam.id
        ),
      ]);

    if (!athleteClass) {
      notFound();
    }

    const athlete = await getRosterAthlete(
      activeTeam.id,
      athleteClass.teamAthleteId
    );

    if (!athlete) {
      notFound();
    }

    const canModify =
      permissions.canAccess &&
      canManage &&
      !academicTerm.isArchived;

    return {
      organization: activeOrganization,

      team: activeTeam,

      athlete,

      athleteClass,

      academicTerm,
      academicTermId,
      workingTerm,

      permissions: {
        canView:
          permissions.canAccess,

        canManage,

        canEdit: canModify,

        canDelete: canModify,
      },
    };
  }
);


// =========================================================
// EXPORTED CONTEXT TYPES
// =========================================================

export type SynQClassSchedulesContext =
  Awaited<
    ReturnType<
      typeof getSynQClassSchedules
    >
  >;

export type SynQAthleteClassScheduleContext =
  Awaited<
    ReturnType<
      typeof getSynQAthleteClassSchedule
    >
  >;

export type SynQAthleteClassContext =
  Awaited<
    ReturnType<
      typeof getSynQAthleteClass
    >
  >;