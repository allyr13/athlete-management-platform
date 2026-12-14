"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@repo/supabase/server";
import { getUserOrganizations } from "@repo/supabase/queries/organizations";
import { ACTIVE_ORGANIZATION_COOKIE } from "@repo/supabase/context/organization";

export async function selectOrganization(
  organizationId: string
): Promise<{ error: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const organizations =
    await getUserOrganizations(user.id);

  const membership = organizations.find(
    (item) =>
      item.organization.id === organizationId
  );

  if (!membership) {
    return {
      error:
        "You do not have access to this organization.",
    };
  }

  const cookieStore = await cookies();

  cookieStore.set(
    ACTIVE_ORGANIZATION_COOKIE,
    organizationId,
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    }
  );

  // Clear the previous team selection when
  // switching organizations.
  cookieStore.delete("active_team_id");

  redirect("/dashboard");
}