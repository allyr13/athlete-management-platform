import type { ReactNode } from "react";

import {
  requireSynQWorkspace,
} from "../../lib/workspace";

import {
  TeamBrandingProvider,
} from "../../components/providers/team-branding-provider";

import {
  WorkspaceSidebar,
  type WorkspaceNavigationProps,
} from "../../components/workspace/workspace-sidebar";

import {
  WorkspaceHeader,
} from "../../components/workspace/workspace-header";

type WorkspaceLayoutProps = {
  children: ReactNode;
};

export default async function WorkspaceLayout({
  children,
}: WorkspaceLayoutProps) {
  const {
    user,
    supabase,
    activeOrganization,
    activeTeam,
    organizations,
    teams,
    canCreateTeam,
    role,
  } = await requireSynQWorkspace();

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("first_name, last_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error(
      "Unable to retrieve workspace profile:",
      profileError.message
    );
  }

  const navigation: WorkspaceNavigationProps = {
    organizations,
    teams,
    activeOrganizationId:
      activeOrganization.id,
    activeTeamId: activeTeam.id,
    canCreateTeam,
  };

  return (
    <TeamBrandingProvider
      team={activeTeam}
      organizationLogoUrl={
        activeOrganization.logo_url
      }
    >
      <div className="flex min-h-dvh bg-background text-foreground">

        {/* Desktop sidebar */}
        <WorkspaceSidebar
          key={`${activeOrganization.id}:${activeTeam.id}`}
          {...navigation}
        />

        {/* Main workspace */}
        <div className="flex min-w-0 flex-1 flex-col">

          <WorkspaceHeader
            key={`${activeOrganization.id}:${activeTeam.id}`}
            firstName={
              profile?.first_name ?? null
            }
            lastName={
              profile?.last_name ?? null
            }
            email={user.email ?? ""}
            role={role}
            teamName={activeTeam.name}
            organizationName={
              activeOrganization.name
            }
            navigation={navigation}
          />

          {/* Individual page content */}
          <div className="min-w-0 flex-1">
            {children}
          </div>

        </div>
      </div>
    </TeamBrandingProvider>
  );
}