import "server-only";

import {
  cache,
} from "react";

import {
  notFound,
} from "next/navigation";

import {
  getTeamRoster,
  getRosterAthlete,
} from "@repo/supabase/queries/athletes";

import {
  getTeamAvailability,
  getAthleteAvailability,
  getAthleteAvailabilityRule,
  canManageAthleteAvailability,
} from "@repo/supabase/queries/athlete-availability";

import {
  getAthleteAvailabilitySummary,
  groupAvailabilityByAthlete,
} from "@repo/supabase/types/athlete-availability";

import {
  getOrganizationLocalDate,
} from "@repo/supabase/types/academic-terms";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  getSynQSchedulingWorkspace,
} from "./working-academic-term";


// =========================================================
// CURRENT ROSTER HELPER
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
// TEAM AVAILABILITY CONTEXT
// =========================================================

export const getSynQAvailability =
  cache(async () => {

    const workspace =
      await getSynQSchedulingWorkspace();

    const {
      activeOrganization,
      activeTeam,
      academicTerm,
      workingTerm,
      permissions,
    } = workspace;


    // ORGANIZATION LOCAL DATE

    const localDate =
      getOrganizationLocalDate(
        activeOrganization.timezone
      );


    // LOAD TEAM DATA

    const [
      roster,
      availability,
      canManage,
    ] = await Promise.all([

      getTeamRoster(
        activeTeam.id
      ),

      getTeamAvailability(
        activeTeam.id,
        activeOrganization.id
      ),

      canManageAthleteAvailability(
        activeTeam.id
      ),

    ]);


    // GROUP AVAILABILITY BY ATHLETE

    const groupedAvailability =
      groupAvailabilityByAthlete(
        availability
      );


    // CURRENT ROSTER

    const currentRoster =
      roster.filter(
        isCurrentRosterAthlete
      );

    const currentRosterIds =
      new Set(
        currentRoster.map(
          (athlete) => athlete.id
        )
      );


    // CURRENT ROSTER AVAILABILITY

    const currentRosterAvailability =
      availability.filter(
        (rule) =>
          currentRosterIds.has(
            rule.teamAthleteId
          )
      );


    // ATHLETE DIRECTORY

    const athletes =
      roster.map((athlete) => {

        const athleteAvailability =
          groupedAvailability.get(
            athlete.id
          ) ?? [];

        const availabilitySummary =
          getAthleteAvailabilitySummary(
            athleteAvailability,
            localDate
          );

        return {
          ...athlete,

          availability:
            athleteAvailability,

          availabilitySummary,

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
        };

      });


    // TEAM SUMMARIES

    const summary =
      getAthleteAvailabilitySummary(
        availability,
        localDate
      );

    const currentRosterSummary =
      getAthleteAvailabilitySummary(
        currentRosterAvailability,
        localDate
      );


    // CURRENT ROSTER COVERAGE

    const currentAthletesWithRules =
      currentRoster.filter(
        (athlete) =>
          (
            groupedAvailability.get(
              athlete.id
            ) ?? []
          ).length > 0
      ).length;

    const currentAthletesWithEnabledRules =
      currentRoster.filter(
        (athlete) =>
          (
            groupedAvailability.get(
              athlete.id
            ) ?? []
          ).some(
            (rule) => rule.isActive
          )
      ).length;


    // PERMISSIONS

    const canModify =
      permissions.canAccess &&
      canManage;


    // RETURN CONTEXT

    return {
      organization:
        activeOrganization,

      team:
        activeTeam,

      academicTerm,

      workingTerm,

      localDate,

      roster,

      currentRoster,

      athletes,

      availability,

      currentRosterAvailability,

      summary,

      currentRosterSummary,

      rosterSummary: {
        totalAthletes:
          roster.length,

        currentAthletes:
          currentRoster.length,

        athletesWithRules:
          currentAthletesWithRules,

        athletesWithoutRules:
          currentRoster.length -
          currentAthletesWithRules,

        athletesWithEnabledRules:
          currentAthletesWithEnabledRules,
      },

      permissions: {
        canView:
          permissions.canAccess,

        canManage,

        canCreate:
          canModify,

        canEdit:
          canModify,

        canActivate:
          canModify,

        canDeactivate:
          canModify,

        canDelete:
          canModify,
      },
    };

  });


// =========================================================
// INDIVIDUAL ATHLETE AVAILABILITY CONTEXT
// =========================================================

export const getSynQAthleteAvailability =
  cache(async (
    teamAthleteId: string
  ) => {

    const workspace =
      await getSynQSchedulingWorkspace();

    const {
      activeOrganization,
      activeTeam,
      academicTerm,
      workingTerm,
      permissions,
    } = workspace;


    // ORGANIZATION LOCAL DATE

    const localDate =
      getOrganizationLocalDate(
        activeOrganization.timezone
      );


    // LOAD ATHLETE DATA

    const [
      athlete,
      availability,
      canManage,
    ] = await Promise.all([

      getRosterAthlete(
        activeTeam.id,
        teamAthleteId
      ),

      getAthleteAvailability(
        activeTeam.id,
        activeOrganization.id,
        teamAthleteId
      ),

      canManageAthleteAvailability(
        activeTeam.id
      ),

    ]);


    // VERIFY ATHLETE

    if (
      !athlete ||

      athlete.organizationId !==
        activeOrganization.id
    ) {

      notFound();

    }


    // ROSTER STATUS

    const currentAthlete =
      isCurrentRosterAthlete(
        athlete
      );


    // AVAILABILITY SUMMARY

    const summary =
      getAthleteAvailabilitySummary(
        availability,
        localDate
      );


    // PERMISSIONS

    const canModify =
      permissions.canAccess &&
      canManage;


    // RETURN CONTEXT

    return {
      organization:
        activeOrganization,

      team:
        activeTeam,

      athlete,

      academicTerm,

      workingTerm,

      localDate,

      availability,

      summary,

      isCurrentRosterAthlete:
        currentAthlete,

      permissions: {
        canView:
          permissions.canAccess,

        canManage,

        canCreate:
          canModify &&
          currentAthlete,

        canEdit:
          canModify,

        canActivate:
          canModify,

        canDeactivate:
          canModify,

        canDelete:
          canModify,
      },
    };

  });


// =========================================================
// SINGLE AVAILABILITY RULE CONTEXT
// =========================================================

export const getSynQAvailabilityRule =
  cache(async (
    availabilityId: string
  ) => {

    const workspace =
      await getSynQSchedulingWorkspace();

    const {
      activeOrganization,
      activeTeam,
      academicTerm,
      workingTerm,
      permissions,
    } = workspace;


    // LOAD AVAILABILITY RULE

    const [
      availabilityRule,
      canManage,
    ] = await Promise.all([

      getAthleteAvailabilityRule(
        activeTeam.id,
        activeOrganization.id,
        availabilityId
      ),

      canManageAthleteAvailability(
        activeTeam.id
      ),

    ]);


    // VERIFY RULE

    if (!availabilityRule) {
      notFound();
    }


    // LOAD ASSOCIATED ATHLETE

    const athlete =
      await getRosterAthlete(
        activeTeam.id,
        availabilityRule.teamAthleteId
      );

    if (
      !athlete ||

      athlete.organizationId !==
        activeOrganization.id
    ) {

      notFound();

    }


    // PERMISSIONS

    const canModify =
      permissions.canAccess &&
      canManage;


    // RETURN CONTEXT

    return {
      organization:
        activeOrganization,

      team:
        activeTeam,

      athlete,

      academicTerm,

      workingTerm,

      availabilityRule,

      isCurrentRosterAthlete:
        isCurrentRosterAthlete(
          athlete
        ),

      permissions: {
        canView:
          permissions.canAccess,

        canManage,

        canEdit:
          canModify,

        canActivate:
          canModify,

        canDeactivate:
          canModify,

        canDelete:
          canModify,
      },
    };

  });


// =========================================================
// EXPORTED CONTEXT TYPES
// =========================================================

export type SynQAvailabilityContext =
  Awaited<
    ReturnType<
      typeof getSynQAvailability
    >
  >;


export type SynQAthleteAvailabilityContext =
  Awaited<
    ReturnType<
      typeof getSynQAthleteAvailability
    >
  >;


export type SynQAvailabilityRuleContext =
  Awaited<
    ReturnType<
      typeof getSynQAvailabilityRule
    >
  >;