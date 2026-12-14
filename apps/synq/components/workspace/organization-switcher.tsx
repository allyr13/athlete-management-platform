"use client";

import {
  Building2,
  LayoutGrid,
} from "lucide-react";

import type {
  OrganizationMembership,
} from "@repo/supabase/context/organization";

import {
  selectOrganization,
} from "../../app/organizations/actions";

import {
  WorkspaceSwitcher,
} from "./workspace-switcher";

type OrganizationSwitcherProps = {
  organizations: OrganizationMembership[];
  activeOrganizationId: string;
  onNavigate?: () => void;
};

export function OrganizationSwitcher({
  organizations,
  activeOrganizationId,
  onNavigate,
}: OrganizationSwitcherProps) {
  const activeMembership = organizations.find(
    (membership) =>
      membership.organization.id ===
      activeOrganizationId
  );

  if (!activeMembership) {
    return null;
  }

  return (
    <WorkspaceSwitcher
      label="Organization"
      menuLabel="Your organizations"
      activeId={activeOrganizationId}
      activeName={
        activeMembership.organization.name
      }
      items={organizations.map((membership) => ({
        id: membership.organization.id,
        name: membership.organization.name,
        description: membership.role.replaceAll(
          "_",
          " "
        ),
      }))}
      links={[
        {
          label: "View all organizations",
          href: "/organizations",
          icon: LayoutGrid,
        },
      ]}
      icon={Building2}
      variant="organization"
      onSelect={selectOrganization}
      onNavigate={onNavigate}
    />
  );
}