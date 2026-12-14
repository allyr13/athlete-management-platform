import { cookies } from "next/headers";
import { getUserOrganizations } from "../queries/organizations";

export const ACTIVE_ORGANIZATION_COOKIE =
  "active_organization_id";

export type OrganizationMembership = Awaited<
  ReturnType<typeof getUserOrganizations>
>[number];

export async function getOrganizationContext(
  userId: string
) {
  const organizations =
    await getUserOrganizations(userId);

  const cookieStore = await cookies();

  const selectedOrganizationId = cookieStore.get(
    ACTIVE_ORGANIZATION_COOKIE
  )?.value;

  const selectedMembership = organizations.find(
    (membership) =>
      membership.organization.id ===
      selectedOrganizationId
  );

  const activeMembership =
    selectedMembership ??
    (organizations.length === 1
      ? organizations[0]
      : null) ??
    null;

  return {
    organizations,
    activeMembership,
    activeOrganization:
      activeMembership?.organization ?? null,
    role: activeMembership?.role ?? null,
    requiresSelection:
      organizations.length > 1 &&
      !activeMembership,
  };
}