
"use client";

import {
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Settings2,
  Sparkles,
} from "lucide-react";

import {
  generateWeeklySchedule,
  type ScheduleGenerationPreview,
} from "@/app/(workspace)/schedule/generation-actions";

import {
  ScheduleGenerationPreviewPanel,
} from "./schedule-generation-preview";

import {
  SchedulePublishControls,
} from "./schedule-publish-controls";

type Props = {
  teamId: string;

  teamName: string;

  initialDate: string;

  today: string;

  activeRequirementCount: number;

  schedulableRequirementCount: number;

  hasCurrentAthletes: boolean;

  hasSchedulableGroups: boolean;

  canGenerate: boolean;
};

const secondaryButtonClassName =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-lg border border-border bg-surface " +
  "px-3 py-2 text-sm font-medium text-foreground " +
  "transition hover:bg-background " +
  "disabled:cursor-not-allowed disabled:opacity-50";

function addDays(
  date: string,
  days: number
): string {
  const parsed = new Date(
    `${date}T00:00:00Z`
  );

  parsed.setUTCDate(
    parsed.getUTCDate() + days
  );

  return parsed.toISOString().slice(0, 10);
}

function getWeekStart(date: string): string {
  const parsed = new Date(
    `${date}T00:00:00Z`
  );

  const weekday = parsed.getUTCDay();

  return addDays(
    date,
    weekday === 0 ? -6 : 1 - weekday
  );
}

function formatDate(date: string): string {
  return new Date(
    `${date}T12:00:00Z`
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ScheduleGenerationManager({
  teamId,
  teamName,
  initialDate,
  today,
  activeRequirementCount,
  schedulableRequirementCount,
  hasCurrentAthletes,
  hasSchedulableGroups,
  canGenerate,
}: Props) {
  const [selectedDate, setSelectedDate] =
    useState(initialDate);

  const [preview, setPreview] =
    useState<ScheduleGenerationPreview | null>(
      null
    );

  const [previewVersion, setPreviewVersion] =
    useState(0);

  const [error, setError] =
    useState<string | null>(null);

  const [isGenerating, setIsGenerating] =
    useState(false);

  const [isPublishing, setIsPublishing] =
    useState(false);

  const pendingRef = useRef(false);

  const publishingRef = useRef(false);

  const isBusy =
    isGenerating || isPublishing;

  const weekStart =
    getWeekStart(selectedDate);

  const weekEnd =
    addDays(weekStart, 6);

  const prerequisites: {
    message: string;
    href?: string;
    linkLabel?: string;
  }[] = [];

  if (!canGenerate) {
    prerequisites.push({
      message:
        "You do not have permission to generate schedules.",
    });
  }

  if (!hasCurrentAthletes) {
    prerequisites.push({
      message:
        "Add athletes to the team roster.",

      href: "/roster",

      linkLabel: "Manage roster",
    });
  }

  if (!hasSchedulableGroups) {
    prerequisites.push({
      message:
        "Create an active practice group containing athletes.",

      href: "/practice-groups",

      linkLabel: "Manage practice groups",
    });
  }

  if (activeRequirementCount === 0) {
    prerequisites.push({
      message:
        "Create at least one active scheduling requirement.",

      href: "/schedule/requirements",

      linkLabel: "Manage requirements",
    });
  } else if (
    schedulableRequirementCount === 0
  ) {
    prerequisites.push({
      message:
        "None of the active requirements are eligible for generation.",

      href: "/schedule/requirements",

      linkLabel: "Review requirements",
    });
  }

  const isReady =
    prerequisites.length === 0;

  function changeDate(date: string) {
    if (
      pendingRef.current ||
      publishingRef.current ||
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date < "1900-01-01" ||
      date > "9999-12-24"
    ) {
      return;
    }

    if (
      !Number.isFinite(
        new Date(`${date}T00:00:00Z`).getTime()
      )
    ) {
      return;
    }

    setSelectedDate(date);
    setPreview(null);
    setError(null);
  }

  function handlePublishingChange(
    publishing: boolean
  ) {
    publishingRef.current = publishing;

    setIsPublishing(publishing);
  }

  function discardPreview() {
    if (
      pendingRef.current ||
      publishingRef.current
    ) {
      return;
    }

    setPreview(null);
    setError(null);
  }

  async function handleGenerate() {
    if (
      !isReady ||
      pendingRef.current ||
      publishingRef.current
    ) {
      return;
    }

    pendingRef.current = true;

    setIsGenerating(true);
    setError(null);
    setPreview(null);

    try {
      const result =
        await generateWeeklySchedule({
          teamId,

          referenceDate: weekStart,
        });

      if (!result.success) {
        setError(result.error);
        return;
      }

      setPreview(result.preview);

      setPreviewVersion(
        (previous) => previous + 1
      );

    } catch (error) {
      console.error(
        "Schedule generation failed:",
        error
      );

      setError(
        "Unable to generate the schedule. Please try again."
      );
    } finally {
      pendingRef.current = false;

      setIsGenerating(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">

      {/* GENERATION CONTROLS */}

      <section className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6">

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Select scheduling week
            </h2>

            <p className="mt-1 text-sm text-muted">
              Generate recurring sessions for {teamName}.
            </p>
          </div>

          <Link
            href="/schedule/requirements"
            className={secondaryButtonClassName}
          >
            <Settings2 className="h-4 w-4" />

            Requirements
          </Link>
        </div>

        {/* WEEK NAVIGATION */}

        <div className="flex flex-col gap-4 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-5 w-5 shrink-0 text-primary" />

            <div>
              <p className="font-semibold text-foreground">
                {formatDate(weekStart)}
                {" – "}
                {formatDate(weekEnd)}
              </p>

              <p className="mt-1 text-xs text-muted">
                Monday through Sunday
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Previous week"
              disabled={isBusy}
              onClick={() =>
                changeDate(addDays(weekStart, -7))
              }
              className={secondaryButtonClassName}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => changeDate(today)}
              className={secondaryButtonClassName}
            >
              This week
            </button>

            <button
              type="button"
              aria-label="Next week"
              disabled={isBusy}
              onClick={() =>
                changeDate(addDays(weekStart, 7))
              }
              className={secondaryButtonClassName}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* DATE PICKER */}

        <div className="max-w-xs space-y-2">
          <label
            htmlFor="generation-date"
            className="block text-sm font-medium text-foreground"
          >
            Jump to a date
          </label>

          <input
            id="generation-date"
            type="date"
            value={selectedDate}
            min="1900-01-01"
            max="9999-12-24"
            disabled={isBusy}
            onChange={(event) =>
              changeDate(event.target.value)
            }
            className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        {/* REQUIREMENT STATUS */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs text-muted">
              Active requirements
            </p>

            <p className="mt-2 text-2xl font-semibold text-foreground">
              {activeRequirementCount}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs text-muted">
              Eligible requirements
            </p>

            <p className="mt-2 text-2xl font-semibold text-foreground">
              {schedulableRequirementCount}
            </p>
          </div>
        </div>

        {/* PREREQUISITES */}

        {!isReady && (
          <div className="space-y-3 rounded-lg border border-warning/30 bg-warning/10 p-4">
            <p className="font-semibold text-foreground">
              Before generating a schedule
            </p>

            {prerequisites.map((item) => (
              <div
                key={item.message}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <p className="text-sm text-muted">
                  {item.message}
                </p>

                {item.href && (
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {item.linkLabel}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}

        {/* GENERATE BUTTON */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <p className="max-w-lg text-sm text-muted">
            Generation checks athlete classes,
            availability, practice groups, and existing
            calendar commitments.
          </p>

          <button
            type="button"
            disabled={!isReady || isBusy}
            onClick={handleGenerate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}

            {isGenerating
              ? "Generating schedule..."
              : preview
                ? "Regenerate schedule"
                : "Generate schedule"}
          </button>
        </div>
      </section>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />

          <div>
            <p className="font-semibold text-danger">
              Schedule generation failed
            </p>

            <p className="mt-1 text-sm text-muted">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* LOADING */}

      {isGenerating && (
        <div
          role="status"
          className="rounded-xl border border-border bg-surface p-10 text-center"
        >
          <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-primary" />

          <h3 className="font-semibold text-foreground">
            Building your weekly schedule
          </h3>

          <p className="mt-2 text-sm text-muted">
            Evaluating available time windows and
            scheduling requirements.
          </p>
        </div>
      )}

      {/* PREVIEW AND PUBLISHING */}

      {!isGenerating && preview && (
        <>
          <ScheduleGenerationPreviewPanel
            preview={preview}
          />

          {canGenerate && (
            <SchedulePublishControls
              key={`${teamId}:${previewVersion}`}
              teamId={teamId}
              preview={preview}
              onPublishingChange={
                handlePublishingChange
              }
              onRegenerationRequired={
                discardPreview
              }
            />
          )}
        </>
      )}

      {/* INITIAL EMPTY STATE */}

      {!isGenerating && !preview && !error && (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
          <Sparkles className="mx-auto mb-4 h-9 w-9 text-primary" />

          <h3 className="font-semibold text-foreground">
            Ready to build your schedule?
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Select a week and generate a proposed
            schedule. Review every session before
            publishing it to your calendar.
          </p>
        </div>
      )}
    </div>
  );
}
