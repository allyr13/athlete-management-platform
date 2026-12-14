import type { ReactNode } from "react";

import {
  requireSynQManager,
} from "../../../lib/workspace";

import {
  SettingsNavigation,
} from "../../../components/settings/settings-navigation";

type SettingsLayoutProps = {
  children: ReactNode;
};

export default async function SettingsLayout({
  children,
}: SettingsLayoutProps) {
  const { activeTeam } =
    await requireSynQManager();

  return (
    <main className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8">

      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Settings
        </h2>

        <p className="mt-2 text-sm text-muted">
          Manage staff, permissions, and workspace
          preferences for {activeTeam.name}.
        </p>
      </div>

      <SettingsNavigation />

      {children}

    </main>
  );
}