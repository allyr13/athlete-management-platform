
import "server-only";

import { cache } from "react";

import { notFound } from "next/navigation";

import {
  canAccessSchedulingRequirements,
  canManageSchedulingRequirements,
  getTeamSchedulingRequirements,
} from "@repo/supabase/queries/scheduling-requirements";

import {
  resolveSchedulingRequirements,
  getSchedulingRequirementSummary,
} from "@repo/supabase/types/scheduling-requirements";

import type {
  ResolvedSchedulingRequirement,
} from "@repo/supabase/types/scheduling-requirements";

import {
  getSynQPracticeGroups,
} from "./practice-groups";


// =========================================================
// SCHEDULING REQUIREMENT PERMISSIONS
// =========================================================

export type SchedulingRequirementPermissions = {
  canView: boolean;

  canManage: boolean;

  canCreate: boolean;

  canEdit: boolean;

  canActivate: boolean;

  canDeactivate: boolean;

  canDelete: boolean;
};


// =========================================================
// GET SYNQ SCHEDULING REQUIREMENTS
// =========================================================

export const getSynQSchedulingRequirements = cache(
  async () => {

    // =====================================================
    // WORKSPACE CONTEXT
    // =====================================================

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
      historicalRoster,
      groups,
      activeGroups,
      inactiveGroups,
      schedulableGroups,
      emptyGroups,
      activeEmptyGroups,
    } = practiceGroupContext;


    // =====================================================
    // VERIFY ACCESS PERMISSIONS
    // =====================================================

    const accessPermission =
      await canAccessSchedulingRequirements(
        team.id
      );

    const canView =
      practiceGroupContext.permissions.canView &&
      accessPermission;

    if (!canView) {
      notFound();
    }


    // =====================================================
    // RETRIEVE SCHEDULING REQUIREMENTS
    // =====================================================

    const [
      schedulingRequirements,
      managementPermission,
    ] = await Promise.all([

      getTeamSchedulingRequirements(
        team.id,
        organization.id
      ),

      canManageSchedulingRequirements(
        team.id
      ),

    ]);


    // =====================================================
    // RESOLVE REQUIREMENT PARTICIPANTS
    // =====================================================

    const requirements =
      resolveSchedulingRequirements(
        schedulingRequirements,
        groups
      );


    // =====================================================
    // ACTIVE AND INACTIVE REQUIREMENTS
    // =====================================================

    const activeRequirements =
      requirements.filter(
        (requirement) =>
          requirement.isActive
      );

    const inactiveRequirements =
      requirements.filter(
        (requirement) =>
          !requirement.isActive
      );


    // =====================================================
    // SCHEDULABLE REQUIREMENTS
    // =====================================================

    const schedulableRequirements =
      activeRequirements.filter(
        (requirement) =>
          requirement.isSchedulable
      );

    const unschedulableRequirements =
      activeRequirements.filter(
        (requirement) =>
          !requirement.isSchedulable
      );


    // =====================================================
    // PARTICIPANT WARNINGS
    // =====================================================

    const requirementsWithoutParticipants =
      activeRequirements.filter(
        (requirement) =>
          !requirement.hasParticipants
      );

    const requirementsWithInactiveGroups =
      activeRequirements.filter(
        (requirement) =>
          requirement.hasInactivePracticeGroups
      );

    const requirementsWithUnresolvedGroups =
      activeRequirements.filter(
        (requirement) =>
          requirement.hasUnresolvedPracticeGroups
      );

    const requirementsWithEmptyGroups =
      activeRequirements.filter(
        (requirement) =>
          requirement.hasEmptyPracticeGroups
      );

    const requirementsWithInvalidGroups =
      activeRequirements.filter(
        (requirement) =>
          requirement.hasInactivePracticeGroups ||
          requirement.hasUnresolvedPracticeGroups ||
          requirement.hasEmptyPracticeGroups ||
          requirement.practiceGroupIds.length === 0
      );


    // =====================================================
    // SCHEDULING CONSTRAINT WARNINGS
    // =====================================================

    const requirementsWithInfeasibleFrequency =
      activeRequirements.filter(
        (requirement) =>
          !requirement.hasFeasibleFrequency
      );

    const requirementsWithInfeasibleTimeWindow =
      activeRequirements.filter(
        (requirement) =>
          !requirement.hasFeasibleTimeWindow
      );

    const requirementsWithInfeasibleConstraints =
      activeRequirements.filter(
        (requirement) =>
          !requirement.hasFeasibleFrequency ||
          !requirement.hasFeasibleTimeWindow
      );


    // =====================================================
    // SUMMARY STATISTICS
    // =====================================================

    const summary =
      getSchedulingRequirementSummary(
        requirements
      );


    // =====================================================
    // WEEKLY SCHEDULING DEMAND
    // =====================================================

    const totalWeeklySessions =
      activeRequirements.reduce(
        (total, requirement) =>
          total + requirement.sessionsPerWeek,
        0
      );

    const totalWeeklyMinutes =
      activeRequirements.reduce(
        (total, requirement) =>
          total + requirement.weeklyRequiredMinutes,
        0
      );

    const schedulableWeeklySessions =
      schedulableRequirements.reduce(
        (total, requirement) =>
          total + requirement.sessionsPerWeek,
        0
      );

    const schedulableWeeklyMinutes =
      schedulableRequirements.reduce(
        (total, requirement) =>
          total + requirement.weeklyRequiredMinutes,
        0
      );

    const weeklyDemand = {
      totalWeeklySessions,

      totalWeeklyMinutes,

      totalWeeklyHours:
        totalWeeklyMinutes / 60,

      schedulableWeeklySessions,

      schedulableWeeklyMinutes,

      schedulableWeeklyHours:
        schedulableWeeklyMinutes / 60,

      unschedulableWeeklySessions:
        totalWeeklySessions -
        schedulableWeeklySessions,

      unschedulableWeeklyMinutes:
        totalWeeklyMinutes -
        schedulableWeeklyMinutes,
    };


    // =====================================================
    // PERMISSIONS
    // =====================================================

    const canManage =
      canView &&
      managementPermission;

    const permissions:
      SchedulingRequirementPermissions = {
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


      // ROSTER

      roster,

      currentRoster,

      historicalRoster,


      // PRACTICE GROUPS

      groups,

      activeGroups,

      inactiveGroups,

      schedulableGroups,

      emptyGroups,

      activeEmptyGroups,


      // SCHEDULING REQUIREMENTS

      schedulingRequirements,

      requirements,

      activeRequirements,

      inactiveRequirements,

      schedulableRequirements,

      unschedulableRequirements,


      // PARTICIPANT WARNINGS

      requirementsWithoutParticipants,

      requirementsWithInactiveGroups,

      requirementsWithUnresolvedGroups,

      requirementsWithEmptyGroups,

      requirementsWithInvalidGroups,


      // CONSTRAINT WARNINGS

      requirementsWithInfeasibleFrequency,

      requirementsWithInfeasibleTimeWindow,

      requirementsWithInfeasibleConstraints,


      // SUMMARY

      summary,

      weeklyDemand,


      // PERMISSIONS

      permissions,


      // CONTEXT FLAGS

      hasRequirements:
        requirements.length > 0,

      hasActiveRequirements:
        activeRequirements.length > 0,

      hasSchedulableRequirements:
        schedulableRequirements.length > 0,

      hasUnschedulableRequirements:
        unschedulableRequirements.length > 0,

      hasSchedulableGroups:
        schedulableGroups.length > 0,

      hasCurrentAthletes:
        currentRoster.length > 0,

      hasRequirementWarnings:
        unschedulableRequirements.length > 0,
    };
  }
);


// =========================================================
// GET INDIVIDUAL SYNQ SCHEDULING REQUIREMENT
// =========================================================

export const getSynQSchedulingRequirement = cache(
  async (
    schedulingRequirementId: string
  ) => {

    // =====================================================
    // TEAM CONTEXT
    // =====================================================

    const context =
      await getSynQSchedulingRequirements();


    // =====================================================
    // FIND REQUIREMENT
    // =====================================================

    const requirement =
      context.requirements.find(
        (item) =>
          item.id === schedulingRequirementId
      );

    if (!requirement) {
      notFound();
    }


    // =====================================================
    // ASSIGNED PRACTICE GROUPS
    // =====================================================

    const assignedGroupIds =
      new Set(
        requirement.practiceGroupIds
      );

    const assignedGroups =
      context.groups.filter(
        (group) =>
          assignedGroupIds.has(group.id)
      );

    const unassignedGroups =
      context.activeGroups.filter(
        (group) =>
          !assignedGroupIds.has(group.id)
      );


    // =====================================================
    // PARTICIPATING ATHLETES
    // =====================================================

    const participantIds =
      new Set(
        requirement.athletes.map(
          (athlete) => athlete.id
        )
      );

    const participants =
      context.currentRoster.filter(
        (athlete) =>
          participantIds.has(athlete.id)
      );

    const nonParticipants =
      context.currentRoster.filter(
        (athlete) =>
          !participantIds.has(athlete.id)
      );


    // =====================================================
    // REQUIREMENT PERMISSIONS
    // =====================================================

    const permissions = {
      ...context.permissions,

      canActivate:
        context.permissions.canActivate &&
        !requirement.isActive,

      canDeactivate:
        context.permissions.canDeactivate &&
        requirement.isActive,
    };


    // =====================================================
    // RETURN INDIVIDUAL REQUIREMENT CONTEXT
    // =====================================================

    return {
      ...context,

      schedulingRequirement:
        context.schedulingRequirements.find(
          (item) =>
            item.id === requirement.id
        ) ?? requirement,

      requirement,

      assignedGroups,

      unassignedGroups,

      participants,

      nonParticipants,

      permissions,
    };
  }
);


// =========================================================
// GROUP REQUIREMENTS BY PRACTICE GROUP
// =========================================================

export function groupSchedulingRequirementsByPracticeGroup(
  requirements:
    readonly ResolvedSchedulingRequirement[]
): Map<string, ResolvedSchedulingRequirement[]> {
  const requirementsByGroup =
    new Map<
      string,
      ResolvedSchedulingRequirement[]
    >();

  for (const requirement of requirements) {
    const groupIds = new Set(
      requirement.practiceGroupIds
    );

    for (const groupId of groupIds) {
      const existing =
        requirementsByGroup.get(groupId) ?? [];

      existing.push(requirement);

      requirementsByGroup.set(
        groupId,
        existing
      );
    }
  }

  return requirementsByGroup;
}


// =========================================================
// GET PRACTICE GROUP SCHEDULING REQUIREMENTS
// =========================================================

export const getSynQPracticeGroupSchedulingRequirements =
  cache(
    async (
      practiceGroupId: string
    ) => {
      const context =
        await getSynQSchedulingRequirements();

      const group =
        context.groups.find(
          (item) =>
            item.id === practiceGroupId
        );

      if (!group) {
        notFound();
      }

      const requirements =
        context.requirements.filter(
          (requirement) =>
            requirement.practiceGroupIds.includes(
              practiceGroupId
            )
        );

      const activeRequirements =
        requirements.filter(
          (requirement) =>
            requirement.isActive
        );

      const inactiveRequirements =
        requirements.filter(
          (requirement) =>
            !requirement.isActive
        );

      const schedulableRequirements =
        activeRequirements.filter(
          (requirement) =>
            requirement.isSchedulable
        );

      const summary =
        getSchedulingRequirementSummary(
          requirements
        );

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

        requirements,

        activeRequirements,

        inactiveRequirements,

        schedulableRequirements,

        summary,

        permissions:
          context.permissions,
      };
    }
  );


// =========================================================
// INFERRED CONTEXT TYPES
// =========================================================

export type SynQSchedulingRequirementsContext =
  Awaited<
    ReturnType<
      typeof getSynQSchedulingRequirements
    >
  >;

export type SynQSchedulingRequirementContext =
  Awaited<
    ReturnType<
      typeof getSynQSchedulingRequirement
    >
  >;

export type SynQPracticeGroupSchedulingRequirementsContext =
  Awaited<
    ReturnType<
      typeof getSynQPracticeGroupSchedulingRequirements
    >
  >;
