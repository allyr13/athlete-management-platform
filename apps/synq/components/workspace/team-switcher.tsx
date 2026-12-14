"use client";

import {
  Users,
  Plus,
  LayoutGrid,
} from "lucide-react";

import type {
  OrganizationTeam,
} from "@repo/supabase/queries/teams";

import { selectTeam } from "../../app/teams/actions";

import {
  WorkspaceSwitcher,
  type SwitcherLink,
} from "./workspace-switcher";

type TeamSwitcherProps = {
  teams: OrganizationTeam[];
  activeTeamId: string;
  canCreateTeam: boolean;
  onNavigate?: () => void;
};

export function TeamSwitcher({
  teams,
  activeTeamId,
  canCreateTeam,
  onNavigate,
}: TeamSwitcherProps) {
  const activeTeam = teams.find(
    (team) => team.id === activeTeamId
  );

  if (!activeTeam) {
    return null;
  }

  const links: SwitcherLink[] = [];

  if (canCreateTeam) {
    links.push({
      label: "Create team",
      href: "/teams/create",
      icon: Plus,
    });
  }

  links.push({
    label: "View all teams",
    href: "/teams",
    icon: LayoutGrid,
  });

  return (
    <WorkspaceSwitcher
      label="Active team"
      menuLabel="Your teams"
      activeId={activeTeamId}
      activeName={activeTeam.name}
      activeDescription={activeTeam.sport.name}
      items={teams.map((team) => ({
        id: team.id,
        name: team.name,
        description: team.sport.name,
      }))}
      links={links}
      icon={Users}
      variant="team"
      onSelect={selectTeam}
      onNavigate={onNavigate}
    />
  );
}