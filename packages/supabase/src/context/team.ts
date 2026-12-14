import { cookies } from "next/headers";
import { getOrganizationContext } from "./organization";
import { getOrganizationTeams } from "../queries/teams";

export const ACTIVE_TEAM_COOKIE = "active_team_id";

export async function getTeamContext(userId: string) {
  const organizationContext =
    await getOrganizationContext(userId);

  const { activeOrganization } = organizationContext;

  const teams = activeOrganization
    ? await getOrganizationTeams(activeOrganization.id)
    : [];

  const cookieStore = await cookies();

  const selectedTeamId = cookieStore.get(
    ACTIVE_TEAM_COOKIE
  )?.value;

  const selectedTeam = teams.find(
    (team) => team.id === selectedTeamId
  );

  const activeTeam =
    selectedTeam ??
    (teams.length === 1 ? teams[0] : null) ??
    null;

  return {
    ...organizationContext,
    teams,
    activeTeam,
    requiresTeamSelection:
      teams.length > 1 && !activeTeam,
    canCreateTeam:
      organizationContext.role === "owner" ||
      organizationContext.role === "admin",
  };
}