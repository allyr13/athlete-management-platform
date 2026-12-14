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
  getRosterSummary,
  getSportPositions,
  canEditAthleteIdentity,
} from "@repo/supabase/queries/athletes";

import {
  requireSynQWorkspace,
} from "./workspace";

// =========================================================
// GET SYNQ ROSTER CONTEXT
// =========================================================

export const getSynQRoster = cache(
  async () => {
    const workspace =
      await requireSynQWorkspace();

    const [
      roster,
      availablePositions,
    ] = await Promise.all([
      getTeamRoster(
        workspace.activeTeam.id
      ),

      getSportPositions(
        workspace.activeTeam.sport_id
      ),
    ]);

    const summary =
      getRosterSummary(roster);

    return {
      roster,
      summary,
      availablePositions,

      team: workspace.activeTeam,
      organization:
        workspace.activeOrganization,

      permissions: {
        canView:
          workspace.permissions.canAccess,

        canCreate:
          workspace.permissions.canCoach,

        canEdit:
          workspace.permissions.canCoach,

        canChangeStatus:
          workspace.permissions.canCoach,

        canManagePositions:
          workspace.permissions.canCoach,

        canAssignExistingAthlete:
          workspace.permissions.canManage &&
          (
            workspace.role === "owner" ||
            workspace.role === "admin"
          ),
      },
    };
  }
);

// =========================================================
// GET INDIVIDUAL SYNQ ROSTER ATHLETE
// =========================================================

export const getSynQRosterAthlete = cache(
  async (teamAthleteId: string) => {
    const workspace =
      await requireSynQWorkspace();

    const athlete =
      await getRosterAthlete(
        workspace.activeTeam.id,
        teamAthleteId
      );

    if (!athlete) {
      notFound();
    }

    const [
      availablePositions,
      canEditIdentity,
    ] = await Promise.all([
      getSportPositions(
        workspace.activeTeam.sport_id
      ),

      workspace.permissions.canCoach
        ? canEditAthleteIdentity(
            athlete.athleteId
          )
        : Promise.resolve(false),
    ]);

    return {
      athlete,
      availablePositions,

      team: workspace.activeTeam,
      organization:
        workspace.activeOrganization,

      permissions: {
        canView:
          workspace.permissions.canAccess,

        canEdit:
          workspace.permissions.canCoach,

        canEditIdentity:
          workspace.permissions.canCoach &&
          canEditIdentity,

        canChangeStatus:
          workspace.permissions.canCoach,

        canManagePositions:
          workspace.permissions.canCoach,
      },
    };
  }
);

export type SynQRosterContext =
  Awaited<
    ReturnType<typeof getSynQRoster>
  >;

export type SynQRosterAthleteContext =
  Awaited<
    ReturnType<typeof getSynQRosterAthlete>
  >;