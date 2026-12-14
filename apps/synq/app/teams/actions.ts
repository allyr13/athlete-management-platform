"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@repo/supabase/server";
import {
  ACTIVE_TEAM_COOKIE,
  getTeamContext,
} from "@repo/supabase/context/team";

export async function selectTeam(
  teamId: string
): Promise<{ error: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const {
    organizations,
    activeOrganization,
    teams,
  } = await getTeamContext(user.id);

  if (organizations.length === 0) {
    redirect("/onboarding");
  }

  if (!activeOrganization) {
    redirect("/organizations");
  }

  const team = teams.find(
    (item) => item.id === teamId
  );

  if (!team) {
    return {
      error: "You do not have access to this team.",
    };
  }

  const cookieStore = await cookies();

  cookieStore.set(ACTIVE_TEAM_COOKIE, team.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  redirect("/dashboard");
}