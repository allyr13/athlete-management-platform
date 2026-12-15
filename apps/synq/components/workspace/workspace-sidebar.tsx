"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  CalendarDays,
  LayoutDashboard,
  Users,
  GraduationCap,
  Clock,
  Layers,
  Settings,
  X,
  CalendarRange,
  type LucideIcon,
} from "lucide-react";

import type {
  OrganizationTeam,
} from "@repo/supabase/queries/teams";

import type {
  OrganizationMembership,
} from "@repo/supabase/context/organization";

import { TeamSwitcher } from "./team-switcher";

import {
  OrganizationSwitcher,
} from "./organization-switcher";


// =========================================================
// TYPES
// =========================================================

export type WorkspaceNavigationProps = {
  organizations: OrganizationMembership[];
  teams: OrganizationTeam[];
  activeOrganizationId: string;
  activeTeamId: string;
  canCreateTeam: boolean;
  canManage: boolean;
};

type WorkspaceSidebarProps =
  WorkspaceNavigationProps & {
    mobile?: boolean;
    onNavigate?: () => void;
    onClose?: () => void;
  };

type NavigationItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  enabled: boolean;
};


// =========================================================
// WORKSPACE NAVIGATION
// =========================================================

const workspaceNavigation: NavigationItem[] = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    enabled: true,
  },
  {
    name: "Roster",
    href: "/roster",
    icon: Users,
    enabled: true,
  },
  {
    name: "Academic Terms",
    href: "/academic-terms",
    icon: CalendarRange,
    enabled: true,
  },
  {
    name: "Class schedules",
    href: "/class-schedules",
    icon: GraduationCap,
    enabled: true,
  },
  {
    name: "Availability",
    href: "/availability",
    icon: Clock,
    enabled: false,
  },
  {
    name: "Practice groups",
    href: "/practice-groups",
    icon: Layers,
    enabled: false,
  },
  {
    name: "Schedule",
    href: "/schedule",
    icon: CalendarDays,
    enabled: false,
  },
];


// =========================================================
// WORKSPACE SIDEBAR
// =========================================================

export function WorkspaceSidebar({
  organizations,
  teams,
  activeOrganizationId,
  activeTeamId,
  canCreateTeam,
  canManage,
  mobile = false,
  onNavigate,
  onClose,
}: WorkspaceSidebarProps) {
  const pathname = usePathname();


  // =======================================================
  // NAVIGATION ITEM
  // =======================================================

  function renderNavigationItem(
    item: NavigationItem
  ) {
    const Icon = item.icon;

    const isActive =
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`);

    if (!item.enabled) {
      return (
        <div
          key={item.href}
          aria-disabled="true"
          title="Coming soon"
          className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm opacity-45"
        >
          <Icon className="h-5 w-5 shrink-0" />

          <span>{item.name}</span>
        </div>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={
          isActive ? "page" : undefined
        }
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
          isActive
            ? "bg-primary-foreground/15 font-semibold"
            : "hover:bg-primary-foreground/10"
        }`}
      >
        <Icon
          className={`h-5 w-5 shrink-0 ${
            isActive
              ? "text-secondary"
              : "opacity-80"
          }`}
        />

        <span>{item.name}</span>
      </Link>
    );
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <aside
      className={`flex-col overflow-y-auto bg-primary text-primary-foreground ${
        mobile
          ? "flex h-full w-full"
          : "sticky top-0 hidden h-dvh w-64 shrink-0 lg:flex"
      }`}
    >

      {/* SYNQ BRANDING */}

      <div className="px-6 pb-6 pt-7">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className="flex items-center gap-3"
          >
            <CalendarDays className="h-8 w-8 text-secondary" />

            <span className="text-3xl font-bold tracking-tight">
              SynQ
            </span>
          </Link>

          {mobile && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="rounded-lg p-2 hover:bg-primary-foreground/10"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="mt-4 h-1 w-12 rounded-full bg-secondary" />
      </div>


      {/* TEAM SELECTOR */}

      <div className="px-4 pb-6">
        <TeamSwitcher
          teams={teams}
          activeTeamId={activeTeamId}
          canCreateTeam={canCreateTeam}
          onNavigate={onNavigate}
        />
      </div>


      {/* MAIN NAVIGATION */}

      <nav
        aria-label="Workspace navigation"
        className="flex-1 px-4"
      >
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest opacity-50">
          Workspace
        </p>

        <div className="space-y-1">
          {workspaceNavigation.map(
            renderNavigationItem
          )}
        </div>


        {/* ADMINISTRATION */}

        {canManage && (
          <>
            <div className="my-6 border-t border-primary-foreground/15" />

            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest opacity-50">
              Administration
            </p>

            <div className="space-y-1">
              {renderNavigationItem({
                name: "Settings",
                href: "/settings",
                icon: Settings,
                enabled: true,
              })}
            </div>
          </>
        )}
      </nav>


      {/* ORGANIZATION SELECTOR */}

      <div className="mt-6 border-t border-primary-foreground/15 p-4">
        <OrganizationSwitcher
          organizations={organizations}
          activeOrganizationId={
            activeOrganizationId
          }
          onNavigate={onNavigate}
        />

        <p className="mt-4 text-center text-[10px] opacity-40">
          SynQ · Athletic Scheduling
        </p>
      </div>
    </aside>
  );
}