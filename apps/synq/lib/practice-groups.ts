import "server-only";

import { cache } from "react";

import { notFound } from "next/navigation";

import {
  getTeamRoster,
  getSportPositions,
} from "@repo/supabase/queries/athletes";

import {
  getTeamPracticeGroups,
  canManagePracticeGroups,
} from "@repo/supabase/queries/practice-groups";

import {
  resolvePracticeGroups,
  getPracticeGroupSummary,
  groupPracticeGroupsByAthlete,
  isCurrentPracticeGroupAthlete,
  sortPracticeGroupAthletes,
  getUniquePracticeGroupAthletes,
  type ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  getOrganizationLocalDate,
} from "@repo/supabase/types/academic-terms";

import {
  getSynQSchedulingWorkspace,
} from "./working-academic-term";


// =========================================================
// PRACTICE GROUP PERMISSIONS
// =========================================================

export type PracticeGroupPermissions = {
  canView: boolean;
  canManage: boolean;

  canCreate: boolean;
  canEdit: boolean;

  canActivate: boolean;
  canDeactivate: boolean;

  canDelete: boolean;
};


// =========================================================
// ATHLETE PRACTICE GROUP MEMBERSHIP
// =========================================================

export type PracticeGroupMembership = {
  id: string;

  name: string;

  color: string;

  membershipType:
    ResolvedPracticeGroup["membershipType"];

  isActive: boolean;
};

export type PracticeGroupRosterAthlete =
  RosterAthlete & {
    practiceGroups: PracticeGroupMembership[];

    activePracticeGroups:
      PracticeGroupMembership[];

    practiceGroupCount: number;

    activePracticeGroupCount: number;

    hasPracticeGroups: boolean;

    hasActivePracticeGroups: boolean;

    isCurrentRosterAthlete: boolean;
  };


// =========================================================
// ROSTER SUMMARY
// =========================================================

export type PracticeGroupRosterSummary = {
  totalAthletes: number;

  currentAthletes: number;

  historicalAthletes: number;

  athletesWithGroups: number;

  athletesWithoutGroups: number;

  athletesWithActiveGroups: number;

  athletesWithoutActiveGroups: number;
};


// =========================================================
// NORMALIZE MEMBERSHIP
// =========================================================

function normalizePracticeGroupMembership(
  group: ResolvedPracticeGroup
): PracticeGroupMembership {
  return {
    id: group.id,

    name: group.name,

    color: group.color,

    membershipType:
      group.membershipType,

    isActive: group.isActive,
  };
}


// =========================================================
// BUILD PRACTICE GROUP ROSTER
// =========================================================

function buildPracticeGroupRoster(
  roster: readonly RosterAthlete[],
  groups: readonly ResolvedPracticeGroup[]
): PracticeGroupRosterAthlete[] {
  const membershipsByAthlete =
    groupPracticeGroupsByAthlete(
      groups,
      false
    );

  return sortPracticeGroupAthletes(
    getUniquePracticeGroupAthletes(
      roster
    )
  ).map((athlete) => {
    const resolvedGroups =
      membershipsByAthlete.get(
        athlete.id
      ) ?? [];

    const practiceGroups =
      resolvedGroups.map(
        normalizePracticeGroupMembership
      );

    const activePracticeGroups =
      practiceGroups.filter(
        (group) => group.isActive
      );

    return {
      ...athlete,

      practiceGroups,

      activePracticeGroups,

      practiceGroupCount:
        practiceGroups.length,

      activePracticeGroupCount:
        activePracticeGroups.length,

      hasPracticeGroups:
        practiceGroups.length > 0,

      hasActivePracticeGroups:
        activePracticeGroups.length > 0,

      isCurrentRosterAthlete:
        isCurrentPracticeGroupAthlete(
          athlete
        ),
    };
  });
}


// =========================================================
// BUILD ROSTER SUMMARY
// =========================================================

function buildPracticeGroupRosterSummary(
  athletes: readonly PracticeGroupRosterAthlete[]
): PracticeGroupRosterSummary {
  const currentAthletes =
    athletes.filter(
      (athlete) =>
        athlete.isCurrentRosterAthlete
    );

  const athletesWithGroups =
    currentAthletes.filter(
      (athlete) =>
        athlete.hasPracticeGroups
    ).length;

  const athletesWithActiveGroups =
    currentAthletes.filter(
      (athlete) =>
        athlete.hasActivePracticeGroups
    ).length;

  return {
    totalAthletes:
      athletes.length,

    currentAthletes:
      currentAthletes.length,

    historicalAthletes:
      athletes.length -
      currentAthletes.length,

    athletesWithGroups,

    athletesWithoutGroups:
      currentAthletes.length -
      athletesWithGroups,

    athletesWithActiveGroups,

    athletesWithoutActiveGroups:
      currentAthletes.length -
      athletesWithActiveGroups,
  };
}


// =========================================================
// GET SYNQ PRACTICE GROUPS
// =========================================================

export const getSynQPracticeGroups = cache(
  async () => {

    // =====================================================
    // WORKSPACE CONTEXT
    // =====================================================

    const workspace =
      await getSynQSchedulingWorkspace();

    const organization =
      workspace.activeOrganization;

    const team =
      workspace.activeTeam;

    const academicTerm =
      workspace.academicTerm;

    const workingTerm =
      workspace.workingTerm;

    const localDate =
      getOrganizationLocalDate(
        organization.timezone
      );


    // =====================================================
    // RETRIEVE PRACTICE GROUP DATA
    // =====================================================

    const [
      rosterRows,
      availablePositions,
      practiceGroups,
      managementPermission,
    ] = await Promise.all([

      getTeamRoster(
        team.id
      ),

      getSportPositions(
        team.sport_id
      ),

      getTeamPracticeGroups(
        team.id,
        organization.id
      ),

      canManagePracticeGroups(
        team.id
      ),

    ]);


    // =====================================================
    // NORMALIZE ROSTER
    // =====================================================

    const roster =
      sortPracticeGroupAthletes(
        getUniquePracticeGroupAthletes(
          rosterRows.filter(
            (athlete) =>
              athlete.teamId === team.id &&
              athlete.organizationId ===
                organization.id
          )
        )
      );

    const currentRoster =
      roster.filter(
        isCurrentPracticeGroupAthlete
      );

    const historicalRoster =
      roster.filter(
        (athlete) =>
          !isCurrentPracticeGroupAthlete(
            athlete
          )
      );


    // =====================================================
    // RESOLVE PRACTICE GROUP MEMBERSHIPS
    // =====================================================

    const groups =
      resolvePracticeGroups(
        practiceGroups,
        currentRoster
      );

    const activeGroups =
      groups.filter(
        (group) => group.isActive
      );

    const inactiveGroups =
      groups.filter(
        (group) => !group.isActive
      );

    const schedulableGroups =
      activeGroups.filter(
        (group) => group.isSchedulable
      );

    const emptyGroups =
      groups.filter(
        (group) => group.isEmpty
      );

    const activeEmptyGroups =
      activeGroups.filter(
        (group) => group.isEmpty
      );


    // =====================================================
    // ATHLETE MEMBERSHIP DIRECTORY
    // =====================================================

    const athletes =
      buildPracticeGroupRoster(
        roster,
        groups
      );

    const currentAthletes =
      athletes.filter(
        (athlete) =>
          athlete.isCurrentRosterAthlete
      );

    const historicalAthletes =
      athletes.filter(
        (athlete) =>
          !athlete.isCurrentRosterAthlete
      );


    // =====================================================
    // SUMMARY STATISTICS
    // =====================================================

    const summary =
      getPracticeGroupSummary(
        groups,
        currentRoster
      );

    const rosterSummary =
      buildPracticeGroupRosterSummary(
        athletes
      );


    // =====================================================
    // PERMISSIONS
    // =====================================================

    const canView =
      workspace.permissions.canAccess;

    const canManage =
      canView &&
      managementPermission;

    const permissions: PracticeGroupPermissions = {
      canView,

      canManage,

      canCreate: canManage,

      canEdit: canManage,

      canActivate: canManage,

      canDeactivate: canManage,

      canDelete: canManage,
    };


    // =====================================================
    // RETURN CONTEXT
    // =====================================================

    return {
      organization,

      team,

      academicTerm,

      workingTerm,

      localDate,

      availablePositions,


      // ROSTER

      roster,

      currentRoster,

      historicalRoster,


      // PRACTICE GROUP CONFIGURATIONS

      practiceGroups,


      // RESOLVED PRACTICE GROUPS

      groups,

      activeGroups,

      inactiveGroups,

      schedulableGroups,

      emptyGroups,

      activeEmptyGroups,


      // ATHLETE MEMBERSHIPS

      athletes,

      currentAthletes,

      historicalAthletes,


      // SUMMARY

      summary,

      rosterSummary,


      // PERMISSIONS

      permissions,
    };
  }
);


// =========================================================
// GET INDIVIDUAL SYNQ PRACTICE GROUP
// =========================================================

export const getSynQPracticeGroup = cache(
  async (
    practiceGroupId: string
  ) => {

    // =====================================================
    // TEAM PRACTICE GROUP CONTEXT
    // =====================================================

    const context =
      await getSynQPracticeGroups();


    // =====================================================
    // FIND GROUP
    // =====================================================

    const group =
      context.groups.find(
        (item) =>
          item.id === practiceGroupId
      );

    if (!group) {
      notFound();
    }


    // =====================================================
    // CURRENT GROUP MEMBERS
    // =====================================================

    const memberIds =
      new Set(
        group.athletes.map(
          (athlete) => athlete.id
        )
      );

    const members =
      context.currentAthletes.filter(
        (athlete) =>
          memberIds.has(
            athlete.id
          )
      );


    // =====================================================
    // NON-MEMBERS
    // =====================================================

    const nonMembers =
      context.currentAthletes.filter(
        (athlete) =>
          !memberIds.has(
            athlete.id
          )
      );


    // =====================================================
    // EXCLUDED MANUAL ASSIGNMENTS
    // =====================================================

    const excludedIds =
      new Set(
        group.excludedTeamAthleteIds
      );

    const excludedAthletes =
      context.athletes.filter(
        (athlete) =>
          excludedIds.has(
            athlete.id
          )
      );

    const knownExcludedIds =
      new Set(
        excludedAthletes.map(
          (athlete) => athlete.id
        )
      );

    const unresolvedExcludedIds =
      group.excludedTeamAthleteIds.filter(
        (id) =>
          !knownExcludedIds.has(id)
      );


    // =====================================================
    // SELECTED POSITIONS
    // =====================================================

    const selectedPositionIds =
      new Set(
        group.positionIds
      );

    const selectedPositions =
      context.availablePositions.filter(
        (position) =>
          selectedPositionIds.has(
            position.id
          )
      );


    // =====================================================
    // GROUP PERMISSIONS
    // =====================================================

    const permissions = {
      ...context.permissions,

      canActivate:
        context.permissions.canActivate &&
        !group.isActive,

      canDeactivate:
        context.permissions.canDeactivate &&
        group.isActive,
    };


    // =====================================================
    // RETURN INDIVIDUAL GROUP CONTEXT
    // =====================================================

    return {
      organization:
        context.organization,

      team:
        context.team,

      academicTerm:
        context.academicTerm,

      workingTerm:
        context.workingTerm,

      localDate:
        context.localDate,

      group,

      roster:
        context.roster,

      currentRoster:
        context.currentRoster,

      availablePositions:
        context.availablePositions,

      selectedPositions,

      members,

      nonMembers,

      excludedAthletes,

      unresolvedExcludedIds,

      permissions,
    };
  }
);


// =========================================================
// GET INDIVIDUAL ATHLETE PRACTICE GROUPS
// =========================================================

export const getSynQAthletePracticeGroups = cache(
  async (
    teamAthleteId: string
  ) => {

    // =====================================================
    // TEAM CONTEXT
    // =====================================================

    const context =
      await getSynQPracticeGroups();


    // =====================================================
    // FIND ATHLETE
    // =====================================================

    const athlete =
      context.athletes.find(
        (item) =>
          item.id === teamAthleteId
      );

    if (!athlete) {
      notFound();
    }


    // =====================================================
    // RESOLVE ATHLETE GROUPS
    // =====================================================

    const groups =
      context.groups.filter(
        (group) =>
          group.athletes.some(
            (member) =>
              member.id === athlete.id
          )
      );

    const activeGroups =
      groups.filter(
        (group) => group.isActive
      );

    const inactiveGroups =
      groups.filter(
        (group) => !group.isActive
      );


    // =====================================================
    // HISTORICAL MANUAL ASSIGNMENTS
    // =====================================================

    const excludedManualGroups =
      context.groups.filter(
        (group) =>
          group.membershipType ===
            "manual" &&
          group.excludedTeamAthleteIds.includes(
            athlete.id
          )
      );


    // =====================================================
    // RETURN ATHLETE CONTEXT
    // =====================================================

    return {
      organization:
        context.organization,

      team:
        context.team,

      academicTerm:
        context.academicTerm,

      workingTerm:
        context.workingTerm,

      localDate:
        context.localDate,

      athlete,

      groups,

      activeGroups,

      inactiveGroups,

      excludedManualGroups,

      isCurrentRosterAthlete:
        athlete.isCurrentRosterAthlete,

      permissions:
        context.permissions,
    };
  }
);


// =========================================================
// INFERRED CONTEXT TYPES
// =========================================================

export type SynQPracticeGroupsContext =
  Awaited<
    ReturnType<
      typeof getSynQPracticeGroups
    >
  >;

export type SynQPracticeGroupContext =
  Awaited<
    ReturnType<
      typeof getSynQPracticeGroup
    >
  >;

export type SynQAthletePracticeGroupsContext =
  Awaited<
    ReturnType<
      typeof getSynQAthletePracticeGroups
    >
  >;