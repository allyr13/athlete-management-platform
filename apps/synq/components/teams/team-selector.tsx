"use client";

import { useState, useTransition } from "react";

import {
  Users,
  ArrowRight,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";

import type { OrganizationTeam } from "@repo/supabase/queries/teams";
import { selectTeam } from "../../app/teams/actions";

type TeamSelectorProps = {
  teams: OrganizationTeam[];
  activeTeamId: string | null;
};

export function TeamSelector({
  teams,
  activeTeamId,
}: TeamSelectorProps) {
  const [isPending, startTransition] =
    useTransition();

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  function handleSelect(teamId: string) {
    if (isPending) return;

    setError(null);
    setSelectedId(teamId);

    startTransition(async () => {
      const result = await selectTeam(teamId);

      if (result?.error) {
        setError(result.error);
        setSelectedId(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {teams.map((team) => {
        const isActive = team.id === activeTeamId;

        const isLoading =
          isPending && selectedId === team.id;

        return (
          <button
            key={team.id}
            type="button"
            disabled={isPending}
            onClick={() => handleSelect(team.id)}
            className={`group flex w-full items-center gap-4 rounded-xl border p-5 text-left transition disabled:opacity-60 ${
              isActive
                ? "border-primary bg-primary-soft"
                : "border-border bg-background hover:border-primary"
            }`}
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Users className="h-6 w-6" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">
                {team.name}
              </h2>

              <p className="text-sm capitalize text-muted">
                {team.sport.name}
                {" · "}
                {team.gender}
                {" · "}
                {team.competition_level.replace(
                  /_/g,
                  " "
                )}
              </p>

              {isActive && (
                <p className="mt-1 text-xs font-medium text-primary">
                  Current team
                </p>
              )}
            </div>

            {isLoading ? (
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
            ) : isActive ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
            ) : (
              <ArrowRight className="h-5 w-5 shrink-0 text-muted transition group-hover:translate-x-1" />
            )}
          </button>
        );
      })}
    </div>
  );
}