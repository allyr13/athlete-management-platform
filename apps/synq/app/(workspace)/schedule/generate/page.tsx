
import Link from "next/link";

import {
  ArrowLeft,
  CalendarDays,
  Settings2,
  ShieldCheck,
} from "lucide-react";

import {
  getSynQSchedulingRequirements,
} from "@/lib/scheduling-requirements";

import {
  getSynQSchedulingConflictContext,
} from "@/lib/scheduling-conflict-context";

import {
  isValidSchedulingDate,
} from "@/lib/scheduling-conflicts";

import {
  ScheduleGenerationManager,
} from "@/components/schedule/schedule-generation-manager";

export const metadata = {
  title: "Generate Schedule | SynQ",
};

type PageProps = {
  searchParams: Promise<{
    date?: string | string[];
  }>;
};

export default async function GenerateSchedulePage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const referenceDate =
    typeof params.date === "string" &&
    isValidSchedulingDate(params.date)
      ? params.date
      : undefined;

  const [
    requirementContext,
    conflictContext,
  ] = await Promise.all([
    getSynQSchedulingRequirements(),

    getSynQSchedulingConflictContext(
      referenceDate
    ),
  ]);

  const {
    team,
    activeRequirements,
    schedulableRequirements,
    permissions,
  } = requirementContext;

  const canGenerate =
    permissions.canView &&
    conflictContext.conflictPermissions.canEvaluate &&
    conflictContext.conflictPermissions.canManage &&
    conflictContext.team.id === team.id &&
    conflictContext.organization.id ===
      requirementContext.organization.id;

  return (
    <div className="min-w-0 w-full px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1600px] space-y-6">

        {/* PAGE HEADER */}

        <div className="space-y-4">
          <Link
            href="/schedule"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />

            Back to schedule
          </Link>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Generate Schedule
              </h1>

              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
                Automatically build a weekly schedule
                for {team.name} using scheduling
                requirements, athlete availability,
                academic commitments, and existing events.
              </p>
            </div>

            <Link
              href="/schedule/requirements"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-background"
            >
              <Settings2 className="h-4 w-4" />

              Scheduling requirements
            </Link>
          </div>
        </div>

        {/* PERMISSIONS */}

        {!canGenerate && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

            <div>
              <p className="font-semibold text-foreground">
                Restricted access
              </p>

              <p className="mt-1 text-sm text-muted">
                You do not have permission to generate
                schedules for this team.
              </p>
            </div>
          </div>
        )}

        {/* GENERATION MANAGER */}

        <ScheduleGenerationManager
          key={`${team.id}:${conflictContext.week.startDate}`}
          teamId={team.id}
          teamName={team.name}
          initialDate={
            referenceDate ??
            conflictContext.localDate
          }
          today={conflictContext.localDate}
          activeRequirementCount={
            activeRequirements.length
          }
          schedulableRequirementCount={
            schedulableRequirements.length
          }
          hasCurrentAthletes={
            conflictContext.coverage.hasCurrentAthletes
          }
          hasSchedulableGroups={
            conflictContext.coverage.hasSchedulableGroups
          }
          canGenerate={canGenerate}
        />

        {/* GENERATION INFORMATION */}

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">
                How automatic scheduling works
              </h2>

              <p className="text-sm leading-relaxed text-muted">
                SynQ searches for eligible session times
                in 15-minute increments. Higher-priority
                requirements are scheduled first, while
                athlete class conflicts, unavailable
                periods, and overlapping commitments
                are avoided.
              </p>

              <p className="text-sm leading-relaxed text-muted">
                Preferred days and availability
                preferences influence session selection.
                Requirements that cannot be fulfilled
                are reported separately.
              </p>

              <p className="text-sm leading-relaxed text-muted">
                Generated schedules remain previews
                until explicitly published.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
