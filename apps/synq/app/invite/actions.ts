"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import {
  createClient,
} from "@repo/supabase/server";

import {
  ACTIVE_ORGANIZATION_COOKIE,
} from "@repo/supabase/context/organization";

import {
  ACTIVE_TEAM_COOKIE,
} from "@repo/supabase/context/team";

export type AcceptInvitationResult =
  | {
      success: true;
      workspaceSelected: boolean;
    }
  | {
      success: false;
      error: string;
    };

export async function acceptStaffInvitation(
  token: string
): Promise<AcceptInvitationResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error:
        "Please sign in before accepting this invitation.",
    };
  }

  if (
    typeof token !== "string" ||
    !/^[0-9a-f]{64}$/.test(token)
  ) {
    return {
      success: false,
      error: "This invitation link is invalid.",
    };
  }

  const {
    data: teamId,
    error,
  } = await supabase.rpc(
    "accept_staff_invitation",
    {
      p_token: token,
    }
  );

  if (error) {
    const knownErrors: Record<string, string> = {
      "Authentication required":
        "Please sign in to continue.",

      "Invalid invitation":
        "This invitation link is invalid.",

      "A verified email address is required":
        "Verify your email address before accepting the invitation.",

      "This invitation is no longer valid":
        "This invitation has expired, been revoked, or already been accepted.",

      "Sign in with the invited email address":
        "Your account does not match the invited email address. Sign in with the correct account.",

      "This team is no longer available":
        "The invited team is no longer available.",

      "The invitation is no longer authorized":
        "This invitation is no longer authorized. Contact your team administrator.",

      "Contact your organization administrator":
        "Your organization membership requires administrator assistance.",

      "You are already a member of this team":
        "You already have a membership with this team.",
    };

    return {
      success: false,
      error:
        knownErrors[error.message] ??
        "Unable to accept the invitation. Please try again.",
    };
  }

  if (!teamId) {
    return {
      success: false,
      error:
        "Unable to retrieve the invited team.",
    };
  }

  // The invitation has now been accepted.
  // Retrieve the newly accessible team.

  const {
    data: team,
    error: teamError,
  } = await supabase
    .from("teams")
    .select("id, organization_id")
    .eq("id", teamId)
    .maybeSingle();

  if (teamError || !team) {
    return {
      success: true,
      workspaceSelected: false,
    };
  }

  const cookieStore = await cookies();

  const cookieOptions = {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };

  cookieStore.set(
    ACTIVE_ORGANIZATION_COOKIE,
    team.organization_id,
    cookieOptions
  );

  cookieStore.set(
    ACTIVE_TEAM_COOKIE,
    team.id,
    cookieOptions
  );

  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/organizations");
  revalidatePath("/teams");

  return {
    success: true,
    workspaceSelected: true,
  };
}