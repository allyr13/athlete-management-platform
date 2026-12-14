"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  ArrowRight,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";

import type { OrganizationMembership } from "@repo/supabase/context/organization";
import { selectOrganization } from "../../app/organizations/actions";

type OrganizationSelectorProps = {
  organizations: OrganizationMembership[];
  activeOrganizationId: string | null;
};

export function OrganizationSelector({
  organizations,
  activeOrganizationId,
}: OrganizationSelectorProps) {
  const [isPending, startTransition] =
    useTransition();

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  function handleSelect(organizationId: string) {
    if (isPending) return;

    setError(null);
    setSelectedId(organizationId);

    startTransition(async () => {
      const result =
        await selectOrganization(organizationId);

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

      {organizations.map((membership) => {
        const organization =
          membership.organization;

        const isActive =
          organization.id === activeOrganizationId;

        const isLoading =
          isPending &&
          selectedId === organization.id;

        return (
          <button
            key={membership.id}
            type="button"
            disabled={isPending}
            onClick={() =>
              handleSelect(organization.id)
            }
            className={`group flex w-full items-center gap-4 rounded-xl border p-5 text-left transition disabled:opacity-60 ${
              isActive
                ? "border-primary bg-primary-soft"
                : "border-border bg-background hover:border-primary"
            }`}
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Building2 className="h-6 w-6" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">
                {organization.name}
              </h2>

              <p className="text-sm capitalize text-muted">
                {organization.organization_type.replace(
                  /_/g,
                  " "
                )}
                {" · "}
                {membership.role}
              </p>

              {isActive && (
                <p className="mt-1 text-xs font-medium text-primary">
                  Current organization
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