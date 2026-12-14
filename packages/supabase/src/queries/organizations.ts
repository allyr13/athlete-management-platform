import { createClient } from "../server";

export async function getUserOrganizations(
  userId: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("organization_members")
    .select(`
      id,
      role,
      is_active,
      organization:organizations!inner (
        id,
        name,
        slug,
        organization_type,
        logo_url,
        timezone,
        is_active
      )
    `)
    .eq("user_id", userId)
    .eq("is_active", true)
    .eq("organization.is_active", true);

  if (error) {
    console.error(
      "Unable to retrieve organizations:",
      error
    );

    throw new Error(
      "Unable to retrieve organizations."
    );
  }

  return data ?? [];
}