"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ChevronDown,
  CircleUserRound,
  Building2,
  Users,
  ShieldCheck,
} from "lucide-react";

import { LogoutButton } from "../auth/logout-button";
import { MobileNavigation } from "./mobile-navigation";

import type {
  WorkspaceNavigationProps,
} from "./workspace-sidebar";

type WorkspaceHeaderProps = {
  firstName: string | null;
  lastName: string | null;
  email: string;
  role: string | null;
  teamName: string;
  organizationName: string;
  navigation: WorkspaceNavigationProps;
};

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/roster": "Roster",
  "/class-schedules": "Class schedules",
  "/availability": "Availability",
  "/practice-groups": "Practice groups",
  "/schedule": "Schedule",
  "/settings": "Settings",
  "/academic-terms": "Academic Terms",
};

function getPageTitle(pathname: string): string {
  const matchingRoute = Object.keys(
    pageTitles
  ).find(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );

  return matchingRoute
    ? pageTitles[matchingRoute]!
    : "Workspace";
}

function getInitials(
  firstName: string | null,
  lastName: string | null,
  email: string
): string {
  const initials = [
    firstName?.trim().charAt(0),
    lastName?.trim().charAt(0),
  ]
    .filter(Boolean)
    .join("")
    .toUpperCase();

  return (
    initials ||
    email.charAt(0).toUpperCase() ||
    "U"
  );
}

export function WorkspaceHeader({
  firstName,
  lastName,
  email,
  role,
  teamName,
  organizationName,
  navigation,
}: WorkspaceHeaderProps) {
  const pathname = usePathname();

  const [isMenuOpen, setIsMenuOpen] =
    useState(false);

  const menuRef =
    useRef<HTMLDivElement>(null);

  const triggerRef =
    useRef<HTMLButtonElement>(null);

  const pageTitle = getPageTitle(pathname);

  const fullName =
    [firstName, lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || email || "User";

  const initials = getInitials(
    firstName,
    lastName,
    email
  );

  const displayRole = role
    ? role.replaceAll("_", " ")
    : "Member";

  useEffect(() => {
    function handleOutsideClick(
      event: MouseEvent
    ) {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node
        )
      ) {
        setIsMenuOpen(false);
      }
    }

    function handleEscape(
      event: KeyboardEvent
    ) {
      if (
        event.key === "Escape" &&
        isMenuOpen
      ) {
        setIsMenuOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6 lg:px-8">

      {/* Navigation and page title */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <MobileNavigation {...navigation} />

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-foreground sm:text-xl">
            {pageTitle}
          </h1>

          <p className="mt-0.5 truncate text-xs text-muted sm:text-sm">
            {teamName}
          </p>
        </div>
      </div>

      {/* Account controls */}
      <div
        ref={menuRef}
        className="relative shrink-0"
      >
        <button
          ref={triggerRef}
          type="button"
          onClick={() =>
            setIsMenuOpen((current) => !current)
          }
          aria-label="Account options"
          aria-expanded={isMenuOpen}
          aria-controls="workspace-account-panel"
          className="flex items-center gap-2 rounded-xl border border-transparent p-1.5 transition-colors hover:border-border hover:bg-background sm:gap-3 sm:p-2"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {initials}
          </div>

          <div className="hidden max-w-40 text-left sm:block">
            <p className="truncate text-sm font-semibold text-foreground">
              {fullName}
            </p>

            <p className="text-xs capitalize text-muted">
              {displayRole}
            </p>
          </div>

          <ChevronDown
            className={`h-4 w-4 text-muted transition-transform ${
              isMenuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isMenuOpen && (
          <div
            id="workspace-account-panel"
            className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
          >
            {/* Account information */}
            <div className="border-b border-border p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {initials}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {fullName}
                  </p>

                  <p className="truncate text-xs text-muted">
                    {email}
                  </p>
                </div>
              </div>

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium capitalize text-foreground">
                <ShieldCheck className="h-3.5 w-3.5" />

                {displayRole}
              </div>
            </div>

            {/* Workspace information */}
            <div className="space-y-3 border-b border-border p-4">
              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    Organization
                  </p>

                  <p className="text-sm font-medium">
                    {organizationName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    Active team
                  </p>

                  <p className="text-sm font-medium">
                    {teamName}
                  </p>
                </div>
              </div>
            </div>

            {/* Account actions */}
            <div className="space-y-1 p-2">
              <div
                aria-disabled="true"
                title="Coming soon"
                className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted opacity-60"
              >
                <CircleUserRound className="h-4 w-4" />

                Account settings
              </div>

              <Link
                href="/teams"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-background"
              >
                <Users className="h-4 w-4 text-muted" />

                View all teams
              </Link>

              <Link
                href="/organizations"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-background"
              >
                <Building2 className="h-4 w-4 text-muted" />

                View all organizations
              </Link>
            </div>

            {/* Logout */}
            <div className="border-t border-border p-3">
              <LogoutButton />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}