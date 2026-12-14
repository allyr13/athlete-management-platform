"use server";

import { revalidatePath } from "next/cache";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  isTeamRole,
} from "../../../lib/staff-roles";

export type CreateStaffInvitationResult =
  | {
      success: true;
      invitationId: string;
      token: string;
      expiresAt: string;
    }
  | {
      success: false;
      error: string;
    };

export type StaffMutationResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

function isUuid(value: string): boolean {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export async function createStaffInvitation(
  teamId: string,
  email: string,
  teamRole: string
): Promise<CreateStaffInvitationResult> {
  const {
    supabase,
    activeTeam,
    permissions,
    role,
  } = await requireSynQWorkspace();

  if (!permissions.canManage) {
    return {
      success: false,
      error:
        "You do not have permission to invite staff.",
    };
  }

  if (teamId !== activeTeam.id) {
    return {
      success: false,
      error:
        "Your active team has changed. Please refresh and try again.",
    };
  }

  if (typeof email !== "string") {
    return {
      success: false,
      error: "Enter a valid email address.",
    };
  }

  const normalizedEmail =
    email.trim().toLowerCase();

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      normalizedEmail
    )
  ) {
    return {
      success: false,
      error: "Enter a valid email address.",
    };
  }

  if (!isTeamRole(teamRole)) {
    return {
      success: false,
      error: "Select a valid team role.",
    };
  }

  const isOrganizationAdmin =
    role === "owner" || role === "admin";

  if (
    teamRole === "head_coach" &&
    !isOrganizationAdmin
  ) {
    return {
      success: false,
      error:
        "Only organization administrators can invite head coaches.",
    };
  }

  const { data, error } = await supabase.rpc(
    "create_staff_invitation",
    {
      p_team_id: activeTeam.id,
      p_email: normalizedEmail,
      p_team_role: teamRole,
    }
  );

  if (error) {
    const knownErrors: Record<string, string> = {
      "Permission denied":
        "You do not have permission to create this invitation.",

      "Invalid email address":
        "Enter a valid email address.",

      "This person is already a team staff member":
        "This person is already a member of your team.",

      "A pending invitation already exists":
        "A pending invitation already exists for this email address.",
    };

    return {
      success: false,
      error:
        knownErrors[error.message] ??
        "Unable to create the invitation. Please try again.",
    };
  }

  const invitation = data?.[0];

  if (!invitation) {
    return {
      success: false,
      error:
        "The invitation could not be retrieved.",
    };
  }

  revalidatePath("/settings");

  return {
    success: true,
    invitationId:
      invitation.invitation_id,
    token:
      invitation.invitation_token,
    expiresAt:
      invitation.invitation_expires_at,
  };
}

export async function updateStaffRole(
  teamId: string,
  membershipId: string,
  newRole: string
): Promise<StaffMutationResult> {
  const {
    user,
    supabase,
    activeTeam,
    permissions,
    role,
  } = await requireSynQWorkspace();

  if (
    !permissions.canManage ||
    teamId !== activeTeam.id
  ) {
    return {
      success: false,
      error:
        "You do not have permission to manage this team.",
    };
  }

  if (
    !isUuid(membershipId) ||
    !isTeamRole(newRole)
  ) {
    return {
      success: false,
      error: "Invalid staff member or role.",
    };
  }

  const {
    data: staff,
    error: staffError,
  } = await supabase.rpc(
    "get_team_staff",
    {
      p_team_id: activeTeam.id,
    }
  );

  const member = staff?.find(
    (item) =>
      item.membership_id === membershipId
  );

  if (
    staffError ||
    !member ||
    !member.is_active
  ) {
    return {
      success: false,
      error:
        "This staff membership is unavailable.",
    };
  }

  if (member.user_id === user.id) {
    return {
      success: false,
      error:
        "You cannot modify your own membership.",
    };
  }

  if (
    ["owner", "admin"].includes(
      member.organization_role
    )
  ) {
    return {
      success: false,
      error:
        "Organization administrators cannot be modified here.",
    };
  }

  const isOrganizationAdmin =
    role === "owner" || role === "admin";

  if (
    !isOrganizationAdmin &&
    (
      member.team_role === "head_coach" ||
      newRole === "head_coach"
    )
  ) {
    return {
      success: false,
      error:
        "Only organization administrators can modify head coach roles.",
    };
  }

  const { data, error } = await supabase.rpc(
    "update_team_staff_role",
    {
      p_membership_id: membershipId,
      p_new_role: newRole,
    }
  );

  if (error || data !== true) {
    return {
      success: false,
      error:
        "Unable to update the staff role. Check your permissions and try again.",
    };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");

  return {
    success: true,
  };
}

export async function removeStaffMember(
  teamId: string,
  membershipId: string
): Promise<StaffMutationResult> {
  const {
    user,
    supabase,
    activeTeam,
    permissions,
    role,
  } = await requireSynQWorkspace();

  if (
    !permissions.canManage ||
    teamId !== activeTeam.id
  ) {
    return {
      success: false,
      error:
        "You do not have permission to manage this team.",
    };
  }

  if (!isUuid(membershipId)) {
    return {
      success: false,
      error: "Invalid staff membership.",
    };
  }

  const {
    data: staff,
    error: staffError,
  } = await supabase.rpc(
    "get_team_staff",
    {
      p_team_id: activeTeam.id,
    }
  );

  const member = staff?.find(
    (item) =>
      item.membership_id === membershipId
  );

  if (
    staffError ||
    !member ||
    !member.is_active
  ) {
    return {
      success: false,
      error:
        "This staff membership is unavailable.",
    };
  }

  if (member.user_id === user.id) {
    return {
      success: false,
      error:
        "You cannot remove your own membership.",
    };
  }

  if (
    ["owner", "admin"].includes(
      member.organization_role
    )
  ) {
    return {
      success: false,
      error:
        "Organization administrators cannot be removed here.",
    };
  }

  const isOrganizationAdmin =
    role === "owner" || role === "admin";

  if (
    member.team_role === "head_coach" &&
    !isOrganizationAdmin
  ) {
    return {
      success: false,
      error:
        "Only organization administrators can remove head coaches.",
    };
  }

  const { data, error } = await supabase.rpc(
    "remove_team_staff",
    {
      p_membership_id: membershipId,
    }
  );

  if (error || data !== true) {
    return {
      success: false,
      error:
        "Unable to remove this staff member.",
    };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");

  return {
    success: true,
  };
}

export async function revokeStaffInvitation(
  teamId: string,
  invitationId: string
): Promise<StaffMutationResult> {
  const {
    supabase,
    activeTeam,
    permissions,
    role,
  } = await requireSynQWorkspace();

  if (
    !permissions.canManage ||
    teamId !== activeTeam.id
  ) {
    return {
      success: false,
      error:
        "You do not have permission to manage this team.",
    };
  }

  if (!isUuid(invitationId)) {
    return {
      success: false,
      error: "Invalid invitation.",
    };
  }

  const {
    data: invitation,
    error: invitationError,
  } = await supabase
    .from("staff_invitations")
    .select("id, team_id, team_role, status")
    .eq("id", invitationId)
    .eq("team_id", activeTeam.id)
    .maybeSingle();

  if (
    invitationError ||
    !invitation ||
    invitation.status !== "pending"
  ) {
    return {
      success: false,
      error:
        "This invitation is no longer pending.",
    };
  }

  const isOrganizationAdmin =
    role === "owner" || role === "admin";

  if (
    invitation.team_role === "head_coach" &&
    !isOrganizationAdmin
  ) {
    return {
      success: false,
      error:
        "Only organization administrators can revoke head coach invitations.",
    };
  }

  const { data, error } = await supabase.rpc(
    "revoke_staff_invitation",
    {
      p_invitation_id: invitationId,
    }
  );

  if (error || data !== true) {
    return {
      success: false,
      error:
        "Unable to revoke this invitation.",
    };
  }

  revalidatePath("/settings");

  return {
    success: true,
  };
}