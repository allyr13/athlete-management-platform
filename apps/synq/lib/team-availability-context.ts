import "server-only";

import { cache } from "react";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import type {
  AthleteAvailability,
  AthleteAvailabilitySummary,
} from "@repo/supabase/types/athlete-availability";

import {
  getAthleteAvailabilitySummary,
} from "@repo/supabase/types/athlete-availability";

import type {
  ClassCalendarMeeting,
  ClassScheduleSummary,
} from "@repo/supabase/types/class-schedules";

import {
  getClassScheduleSummary,
} from "@repo/supabase/types/class-schedules";

import {
  getSynQAvailability,
} from "./athlete-availability";

import {
  getSynQClassSchedules,
} from "./class-schedules";

import {
  getUniqueAvailabilityAthletes,
} from "./team-availability";

import type {
  TeamAvailabilityAthlete,
} from "./team-availability";


// =========================================================
// TEAM AVAILABILITY DIRECTORY ATHLETE
// =========================================================

export type TeamAvailabilityDirectoryAthlete =
  RosterAthlete & {
    hasClasses: boolean;

    hasAvailability: boolean;

    hasEnabledAvailability: boolean;

    isCurrentRosterAthlete: boolean;

    classSummary: ClassScheduleSummary;

    availabilitySummary:
      AthleteAvailabilitySummary;
  };


// =========================================================
// POSITION FILTER OPTION
// =========================================================

export type TeamAvailabilityPositionOption = {
  positionId: string;

  name: string;

  abbreviation: string;

  sortOrder: number;

  athleteCount: number;
};


// =========================================================
// DATA COVERAGE SUMMARY
// =========================================================

export type TeamAvailabilityCoverage = {
  totalRosterAthletes: number;

  currentRosterAthletes: number;

  historicalRosterAthletes: number;

  athletesWithClasses: number;

  athletesWithoutClasses: number;

  athletesWithAvailability: number;

  athletesWithoutAvailability: number;

  athletesWithEnabledAvailability: number;

  athletesWithBothDataSources: number;

  athletesWithoutEitherDataSource: number;

  academicCoveragePercentage: number | null;

  availabilityCoveragePercentage: number;

  combinedCoveragePercentage: number;

  hasSelectedAcademicTerm: boolean;
};


// =========================================================
// TEAM AVAILABILITY PERMISSIONS
// =========================================================

export type TeamAvailabilityPermissions = {
  canView: boolean;

  canManageAvailability: boolean;

  canManageClassSchedules: boolean;

  canCreateAvailability: boolean;

  canEditAvailability: boolean;

  canActivateAvailability: boolean;

  canDeactivateAvailability: boolean;

  canDeleteAvailability: boolean;
};


// =========================================================
// CURRENT ROSTER CHECK
// =========================================================

function isCurrentRosterAthlete(
  athlete: RosterAthlete
): boolean {
  return (
    athlete.isAthleteActive &&

    (
      athlete.rosterStatus === "active" ||
      athlete.rosterStatus === "inactive" ||
      athlete.rosterStatus === "redshirt"
    )
  );
}


// =========================================================
// COVERAGE PERCENTAGE
// =========================================================

function getCoveragePercentage(
  count: number,
  total: number
): number {
  if (total === 0) {
    return 0;
  }

  return (count / total) * 100;
}


// =========================================================
// GROUP AVAILABILITY RULES BY ATHLETE
// =========================================================

function groupAvailabilityRulesByAthlete(
  availability: AthleteAvailability[]
): Map<string, AthleteAvailability[]> {
  const grouped = new Map<
    string,
    AthleteAvailability[]
  >();

  for (const rule of availability) {
    const existing =
      grouped.get(rule.teamAthleteId) ?? [];

    existing.push(rule);

    grouped.set(
      rule.teamAthleteId,
      existing
    );
  }

  return grouped;
}


// =========================================================
// CREATE POSITION FILTER OPTIONS
// =========================================================

export function getTeamAvailabilityPositionOptions(
  athletes: TeamAvailabilityAthlete[]
): TeamAvailabilityPositionOption[] {
  const positions = new Map<
    string,
    TeamAvailabilityPositionOption
  >();

  const uniqueAthletes =
    getUniqueAvailabilityAthletes(
      athletes
    );

  for (const athlete of uniqueAthletes) {
    const countedPositions =
      new Set<string>();

    for (const position of athlete.positions) {
      if (
        countedPositions.has(
          position.positionId
        )
      ) {
        continue;
      }

      countedPositions.add(
        position.positionId
      );

      const existing = positions.get(
        position.positionId
      );

      if (existing) {
        existing.athleteCount += 1;
        continue;
      }

      positions.set(
        position.positionId,
        {
          positionId:
            position.positionId,

          name:
            position.name,

          abbreviation:
            position.abbreviation,

          sortOrder:
            position.sortOrder,

          athleteCount: 1,
        }
      );
    }
  }

  return [...positions.values()].sort(
    (first, second) =>
      first.sortOrder -
        second.sortOrder ||

      first.name.localeCompare(
        second.name
      ) ||

      first.positionId.localeCompare(
        second.positionId
      )
  );
}


// =========================================================
// NORMALIZE ATHLETE FOR CALCULATION ENGINE
// =========================================================

function toTeamAvailabilityAthlete(
  athlete: TeamAvailabilityDirectoryAthlete
): TeamAvailabilityAthlete {
  return {
    id: athlete.id,

    displayName:
      athlete.displayName,

    jerseyNumber:
      athlete.jerseyNumber,

    hasClasses:
      athlete.hasClasses,

    hasAvailability:
      athlete.hasAvailability,

    positions: athlete.positions.map(
      (position) => ({
        positionId:
          position.positionId,

        name:
          position.name,

        abbreviation:
          position.abbreviation,

        sortOrder:
          position.sortOrder,
      })
    ),
  };
}


// =========================================================
// BUILD DATA COVERAGE SUMMARY
// =========================================================

function getTeamAvailabilityCoverage(
  directory: TeamAvailabilityDirectoryAthlete[],
  hasSelectedAcademicTerm: boolean
): TeamAvailabilityCoverage {
  const currentAthletes =
    directory.filter(
      (athlete) =>
        athlete.isCurrentRosterAthlete
    );

  const totalRosterAthletes =
    directory.length;

  const currentRosterAthletes =
    currentAthletes.length;

  const athletesWithClasses =
    currentAthletes.filter(
      (athlete) =>
        athlete.hasClasses
    ).length;

  const athletesWithAvailability =
    currentAthletes.filter(
      (athlete) =>
        athlete.hasAvailability
    ).length;

  const athletesWithEnabledAvailability =
    currentAthletes.filter(
      (athlete) =>
        athlete.hasEnabledAvailability
    ).length;

  const athletesWithBothDataSources =
    currentAthletes.filter(
      (athlete) =>
        athlete.hasClasses &&
        athlete.hasAvailability
    ).length;

  const athletesWithoutEitherDataSource =
    currentAthletes.filter(
      (athlete) =>
        !athlete.hasClasses &&
        !athlete.hasAvailability
    ).length;

  return {
    totalRosterAthletes,

    currentRosterAthletes,

    historicalRosterAthletes:
      totalRosterAthletes -
      currentRosterAthletes,

    athletesWithClasses,

    athletesWithoutClasses:
      currentRosterAthletes -
      athletesWithClasses,

    athletesWithAvailability,

    athletesWithoutAvailability:
      currentRosterAthletes -
      athletesWithAvailability,

    athletesWithEnabledAvailability,

    athletesWithBothDataSources,

    athletesWithoutEitherDataSource,

    academicCoveragePercentage:
      hasSelectedAcademicTerm
        ? getCoveragePercentage(
            athletesWithClasses,
            currentRosterAthletes
          )
        : null,

    availabilityCoveragePercentage:
      getCoveragePercentage(
        athletesWithAvailability,
        currentRosterAthletes
      ),

    combinedCoveragePercentage:
      getCoveragePercentage(
        currentRosterAthletes -
          athletesWithoutEitherDataSource,

        currentRosterAthletes
      ),

    hasSelectedAcademicTerm,
  };
}


// =========================================================
// MAIN TEAM AVAILABILITY CONTEXT
// =========================================================

export const getSynQTeamAvailability = cache(
  async function getSynQTeamAvailability() {
    // -----------------------------------------------------
    // LOAD EXISTING SERVER-SIDE CONTEXTS
    // -----------------------------------------------------

    const [
      availabilityContext,
      classScheduleContext,
    ] = await Promise.all([
      getSynQAvailability(),

      getSynQClassSchedules(),
    ]);


    // -----------------------------------------------------
    // VALIDATE WORKSPACE CONSISTENCY
    // -----------------------------------------------------

    if (
      availabilityContext.organization.id !==
        classScheduleContext.organization.id ||

      availabilityContext.team.id !==
        classScheduleContext.team.id
    ) {
      throw new Error(
        "Team availability workspace contexts do not match."
      );
    }

    if (
      (availabilityContext.academicTerm?.id ?? null) !==
      (classScheduleContext.academicTerm?.id ?? null)
    ) {
      throw new Error(
        "Team availability academic term contexts do not match."
      );
    }


    // -----------------------------------------------------
    // WORKSPACE VALUES
    // -----------------------------------------------------

    const organization =
      availabilityContext.organization;

    const team =
      availabilityContext.team;

    const academicTerm =
      availabilityContext.academicTerm;

    const workingTerm =
      availabilityContext.workingTerm;

    const localDate =
      availabilityContext.localDate;

    const hasSelectedAcademicTerm =
      academicTerm !== null;


    // -----------------------------------------------------
    // VERIFY VIEW PERMISSIONS
    // -----------------------------------------------------

    const canView =
      availabilityContext.permissions.canView &&
      classScheduleContext.permissions.canView;

    if (!canView) {
      throw new Error(
        "Team availability access is not permitted."
      );
    }


    // -----------------------------------------------------
    // ROSTER
    // -----------------------------------------------------

    const roster =
      availabilityContext.roster;

    const currentRoster =
      roster.filter(
        isCurrentRosterAthlete
      );

    const historicalRoster =
      roster.filter(
        (athlete) =>
          !isCurrentRosterAthlete(
            athlete
          )
      );

    const currentRosterIds =
      new Set(
        currentRoster.map(
          (athlete) => athlete.id
        )
      );


    // -----------------------------------------------------
    // ACADEMIC DATA
    // -----------------------------------------------------

    const classes =
      hasSelectedAcademicTerm
        ? classScheduleContext.classes
        : [];

    const currentRosterClasses =
      classes.filter(
        (athleteClass) =>
          currentRosterIds.has(
            athleteClass.teamAthleteId
          )
      );

    const classScheduleByAthlete =
      new Map(
        classScheduleContext.athletes.map(
          (athlete) => [
            athlete.id,
            athlete,
          ] as const
        )
      );


    // -----------------------------------------------------
    // AVAILABILITY DATA
    // -----------------------------------------------------

    const availability =
      availabilityContext.availability;

    const currentRosterAvailability =
      availability.filter(
        (rule) =>
          currentRosterIds.has(
            rule.teamAthleteId
          )
      );

    const availabilityByAthlete =
      groupAvailabilityRulesByAthlete(
        availability
      );


    // -----------------------------------------------------
    // BUILD ATHLETE DIRECTORY
    // -----------------------------------------------------

    const directory:
      TeamAvailabilityDirectoryAthlete[] =
        roster.map(
          (athlete) => {
            const classSchedule =
              classScheduleByAthlete.get(
                athlete.id
              );

            const athleteClasses =
              hasSelectedAcademicTerm
                ? classSchedule?.classes ?? []
                : [];

            const athleteAvailability =
              availabilityByAthlete.get(
                athlete.id
              ) ?? [];

            return {
              ...athlete,

              hasClasses:
                athleteClasses.length > 0,

              hasAvailability:
                athleteAvailability.length > 0,

              hasEnabledAvailability:
                athleteAvailability.some(
                  (rule) => rule.isActive
                ),

              isCurrentRosterAthlete:
                isCurrentRosterAthlete(
                  athlete
                ),

              classSummary:
                getClassScheduleSummary(
                  athleteClasses
                ),

              availabilitySummary:
                getAthleteAvailabilitySummary(
                  athleteAvailability,
                  localDate
                ),
            };
          }
        );


    // -----------------------------------------------------
    // CURRENT AND HISTORICAL DIRECTORY
    // -----------------------------------------------------

    const currentDirectory =
      directory.filter(
        (athlete) =>
          athlete.isCurrentRosterAthlete
      );

    const historicalDirectory =
      directory.filter(
        (athlete) =>
          !athlete.isCurrentRosterAthlete
      );


    // -----------------------------------------------------
    // CALCULATION ENGINE ATHLETES
    // -----------------------------------------------------

    const athletes =
      getUniqueAvailabilityAthletes(
        currentDirectory.map(
          toTeamAvailabilityAthlete
        )
      );


    // -----------------------------------------------------
    // CALCULATION ENGINE CLASS MEETINGS
    // -----------------------------------------------------

    const calendarMeetings:
      ClassCalendarMeeting[] =
        hasSelectedAcademicTerm
          ? classScheduleContext.calendarMeetings.filter(
              (meeting) =>
                currentRosterIds.has(
                  meeting.teamAthleteId
                )
            )
          : [];


    // -----------------------------------------------------
    // CALCULATION ENGINE AVAILABILITY RULES
    // -----------------------------------------------------

    const enabledAvailability =
      currentRosterAvailability.filter(
        (rule) =>
          rule.isActive
      );


    // -----------------------------------------------------
    // POSITION FILTER OPTIONS
    // -----------------------------------------------------

    const positions =
      getTeamAvailabilityPositionOptions(
        athletes
      );


    // -----------------------------------------------------
    // DATA COVERAGE
    // -----------------------------------------------------

    const coverage =
      getTeamAvailabilityCoverage(
        directory,
        hasSelectedAcademicTerm
      );


    // -----------------------------------------------------
    // SUMMARY STATISTICS
    // -----------------------------------------------------

    const classSummary =
      getClassScheduleSummary(
        currentRosterClasses
      );

    const availabilitySummary =
      getAthleteAvailabilitySummary(
        currentRosterAvailability,
        localDate
      );


    // -----------------------------------------------------
    // PERMISSIONS
    // -----------------------------------------------------

    const permissions:
      TeamAvailabilityPermissions = {
        canView,

        canManageAvailability:
          availabilityContext.permissions.canManage,

        canManageClassSchedules:
          classScheduleContext.permissions.canManage,

        canCreateAvailability:
          availabilityContext.permissions.canCreate,

        canEditAvailability:
          availabilityContext.permissions.canEdit,

        canActivateAvailability:
          availabilityContext.permissions.canActivate,

        canDeactivateAvailability:
          availabilityContext.permissions.canDeactivate,

        canDeleteAvailability:
          availabilityContext.permissions.canDelete,
      };


    // -----------------------------------------------------
    // RETURN UNIFIED TEAM AVAILABILITY CONTEXT
    // -----------------------------------------------------

    return {
      // Workspace

      organization,

      team,

      academicTerm,

      workingTerm,

      localDate,

      timezone:
        organization.timezone,

      hasSelectedAcademicTerm,


      // Roster

      roster,

      currentRoster,

      historicalRoster,


      // Athlete directory

      directory,

      currentDirectory,

      historicalDirectory,


      // Heatmap calculation data

      athletes,

      calendarMeetings,

      enabledAvailability,

      positions,


      // Academic records

      classes,

      currentRosterClasses,


      // Availability records

      availability,

      currentRosterAvailability,


      // Statistics

      coverage,

      classSummary,

      availabilitySummary,


      // Permissions

      permissions,
    };
  }
);


// =========================================================
// EXPORTED CONTEXT TYPE
// =========================================================

export type SynQTeamAvailabilityContext =
  Awaited<
    ReturnType<
      typeof getSynQTeamAvailability
    >
  >;