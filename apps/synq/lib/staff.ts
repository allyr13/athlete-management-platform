import "server-only";

import {
  createClient,
} from "@repo/supabase/server";

export async function getTeamStaff(
  teamId: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_team_staff",
    {
      p_team_id: teamId,
    }
  );

  if (error) {
    throw new Error(
      `Unable to retrieve team staff: ${error.message}`
    );
  }

  return data ?? [];
}

export async function getStaffInvitations(
  teamId: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("staff_invitations")
    .select(`
      id,
      organization_id,
      team_id,
      email,
      team_role,
      status,
      invited_by,
      accepted_by,
      revoked_by,
      expires_at,
      accepted_at,
      revoked_at,
      created_at,
      updated_at
    `)
    .eq("team_id", teamId)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Unable to retrieve invitations: ${error.message}`
    );
  }

  return (data ?? []).map((invitation) => ({
    ...invitation,

    effectiveStatus:
      invitation.status === "pending" &&
      new Date(invitation.expires_at).getTime() <=
        Date.now()
        ? "expired"
        : invitation.status,
  }));
}

export type TeamStaffMember = Awaited<
  ReturnType<typeof getTeamStaff>
>[number];

export type StaffInvitation = Awaited<
  ReturnType<typeof getStaffInvitations>
>[number];

export const TEAM_ROLE_LABELS: Record<
  string,
  string
> = {
  head_coach: "Head coach",
  assistant_coach: "Assistant coach",
  graduate_assistant: "Graduate assistant",
  team_manager: "Team manager",
  viewer: "Viewer",
};

export function formatTeamRole(
  role: string
): string {
  return (
    TEAM_ROLE_LABELS[role] ??
    role.replaceAll("_", " ")
  );
}