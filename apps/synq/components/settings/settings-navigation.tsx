"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Users,
  Palette,
  SlidersHorizontal,
  ShieldCheck,
} from "lucide-react";

const settingsNavigation = [
  {
    label: "Staff management",
    href: "/settings",
    icon: Users,
    enabled: true,
  },
  {
    label: "Team branding",
    href: "/settings/branding",
    icon: Palette,
    enabled: false,
  },
  {
    label: "Preferences",
    href: "/settings/preferences",
    icon: SlidersHorizontal,
    enabled: false,
  },
  {
    label: "Permissions",
    href: "/settings/permissions",
    icon: ShieldCheck,
    enabled: false,
  },
];

export function SettingsNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Settings navigation"
      className="flex gap-2 overflow-x-auto rounded-xl border border-border bg-surface p-2"
    >
      {settingsNavigation.map((item) => {
        const Icon = item.icon;

        const isActive =
          pathname === item.href;

        if (!item.enabled) {
          return (
            <div
              key={item.href}
              aria-disabled="true"
              title="Coming soon"
              className="flex shrink-0 cursor-not-allowed items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm text-muted opacity-50"
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </div>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={
              isActive ? "page" : undefined
            }
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:bg-background hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}