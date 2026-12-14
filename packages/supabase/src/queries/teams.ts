import { createClient } from "../server";

export async function getOrganizationTeams(
  organizationId: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("teams")
    .select(`
      id,
      organization_id,
      sport_id,
      name,
      slug,
      gender,
      competition_level,
      logo_url,
      primary_color,
      secondary_color,
      is_active,
      sport:sports!inner (
        id,
        name,
        slug
      )
    `)
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error("Unable to retrieve teams:", error);

    throw new Error("Unable to retrieve teams.");
  }

  return data ?? [];
}

export type OrganizationTeam = Awaited<
  ReturnType<typeof getOrganizationTeams>
>[number];