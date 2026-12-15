
"use client";

import {
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertTriangle,
  CalendarCheck,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import type {
  ScheduleGenerationPreview,
} from "@/app/(workspace)/schedule/generation-actions";

import {
  publishWeeklySchedule,
} from "@/app/(workspace)/schedule/publish-actions";

type Props = {
  teamId: string;

  preview: ScheduleGenerationPreview;

  onPublishingChange: (
    isPublishing: boolean
  ) => void;

  onRegenerationRequired: () => void;
};

export function SchedulePublishControls({
  teamId,
  preview,
  onPublishingChange,
  onRegenerationRequired,
}: Props) {
  const router = useRouter();

  const pendingRef = useRef(false);

  const [confirmed, setConfirmed] =
    useState(false);

  const [acceptPartial, setAcceptPartial] =
    useState(false);

  const [acceptWarnings, setAcceptWarnings] =
    useState(false);

  const [isPublishing, setIsPublishing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [requiresRegeneration, setRequiresRegeneration] =
    useState(false);

  const [published, setPublished] =
    useState(false);

  const {
    generation,
    warnings,
  } = preview;

  const hasPartialSchedule =
    generation.summary.unscheduledSessions > 0;

  const hasWarnings =
    warnings.length > 0;

  const canPublish =
    generation.sessions.length > 0 &&
    confirmed &&
    (!hasPartialSchedule || acceptPartial) &&
    (!hasWarnings || acceptWarnings) &&
    !isPublishing &&
    !published &&
    !requiresRegeneration;

  async function handlePublish() {
    if (
      !canPublish ||
      pendingRef.current
    ) {
      return;
    }

    pendingRef.current = true;

    setIsPublishing(true);
    setError(null);

    onPublishingChange(true);

    try {
      const result =
        await publishWeeklySchedule({
          teamId,

          weekStartDate:
            generation.weekStartDate,

          reviewedEvents:
            generation.sessions.map(
              (session) => session.event
            ),

          acceptPartialSchedule:
            acceptPartial,

          acceptWarnings,
        });

      if (!result.success) {
        setError(result.error);

        setRequiresRegeneration(
          result.requiresRegeneration ?? false
        );

        return;
      }

      setPublished(true);

      router.push(
        `/schedule?date=${encodeURIComponent(
          result.weekStartDate
        )}`
      );

      router.refresh();

    } catch (error) {
      console.error(
        "Schedule publication failed:",
        error
      );

      setError(
        "Publication could not be confirmed. " +
        "Check your calendar before retrying."
      );
    } finally {
      pendingRef.current = false;

      setIsPublishing(false);

      onPublishingChange(false);
    }
  }

  if (generation.sessions.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5 rounded-xl border border-primary/30 bg-surface p-5 sm:p-6">

      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <CalendarCheck className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Publish schedule
          </h2>

          <p className="mt-1 text-sm text-muted">
            Add {generation.sessions.length} generated
            sessions to your team calendar.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-border bg-background p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

        <p className="text-sm leading-relaxed text-muted">
          SynQ will recheck the proposed schedule before
          publishing. Existing calendar events will not
          be removed or replaced.
        </p>
      </div>

      <fieldset
        disabled={isPublishing || published}
        className="space-y-4"
      >
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) =>
              setConfirmed(event.target.checked)
            }
            className="mt-1 h-4 w-4 shrink-0 accent-primary"
          />

          <span className="text-sm text-foreground">
            I have reviewed the generated sessions and
            want to add them to the team calendar.
          </span>
        </label>

        {hasPartialSchedule && (
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={acceptPartial}
              onChange={(event) =>
                setAcceptPartial(event.target.checked)
              }
              className="mt-1 h-4 w-4 shrink-0 accent-primary"
            />

            <span className="text-sm text-foreground">
              I understand that{" "}
              {generation.summary.unscheduledSessions}{" "}
              requested sessions remain unscheduled.
            </span>
          </label>
        )}

        {hasWarnings && (
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={acceptWarnings}
              onChange={(event) =>
                setAcceptWarnings(event.target.checked)
              }
              className="mt-1 h-4 w-4 shrink-0 accent-primary"
            />

            <span className="text-sm text-foreground">
              I have reviewed and acknowledge the
              scheduling warnings.
            </span>
          </label>
        )}
      </fieldset>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/10 p-4"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />

          <div className="space-y-2">
            <p className="text-sm text-foreground">
              {error}
            </p>

            {requiresRegeneration && (
              <button
                type="button"
                onClick={onRegenerationRequired}
                className="text-sm font-medium text-primary hover:underline"
              >
                Discard outdated preview
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        <p className="max-w-md text-xs leading-relaxed text-muted">
          Automatic schedules can be published once
          per team per week. Published events can be
          managed individually from the calendar.
        </p>

        <button
          type="button"
          disabled={!canPublish}
          onClick={handlePublish}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPublishing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CalendarCheck className="h-4 w-4" />
          )}

          {published
            ? "Schedule published"
            : isPublishing
              ? "Publishing schedule..."
              : `Publish ${generation.sessions.length} sessions`}
        </button>
      </div>
    </section>
  );
}
