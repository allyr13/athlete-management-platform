
"use client";

import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Users,
} from "lucide-react";

import {
  formatScheduledEventType,
} from "@repo/supabase/types/scheduled-events";

import type {
  ScheduleGenerationPreview,
} from "@/app/(workspace)/schedule/generation-actions";

type Props = {
  preview: ScheduleGenerationPreview;
};

function formatDate(date: string): string {
  return new Date(
    `${date}T12:00:00Z`
  ).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  if (
    hours === undefined ||
    minutes === undefined ||
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes)
  ) {
    return time;
  }

  if (hours === 24) {
    return "12:00 AM";
  }

  return `${hours % 12 || 12}:${String(minutes).padStart(
    2,
    "0"
  )} ${hours >= 12 ? "PM" : "AM"}`;
}

function SummaryCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-5">
      <p className="text-sm font-medium text-muted">
        {label}
      </p>

      <p className="mt-3 text-3xl font-semibold text-foreground">
        {value}
      </p>

      <p className="mt-1 text-xs text-muted">
        {description}
      </p>
    </div>
  );
}

export function ScheduleGenerationPreviewPanel({
  preview,
}: Props) {
  const {
    generation,
    warnings,
    existingEventCount,
  } = preview;

  const {
    summary,
    sessions,
    unscheduledRequirements,
    requirementResults,
  } = generation;

  const dates = [
    ...new Set(
      sessions.map(
        (session) => session.event.eventDate
      )
    ),
  ].sort();

  return (
    <div className="min-w-0 space-y-6">

      {/* PREVIEW HEADER */}

      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Generated schedule
        </h2>

        <p className="mt-1 text-sm text-muted">
          {formatDate(generation.weekStartDate)}
          {" – "}
          {formatDate(generation.weekEndDate)}
        </p>
      </div>

      {/* SUMMARY */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Scheduled sessions"
          value={`${summary.scheduledSessions}/${summary.requestedSessions}`}
          description="Requested weekly sessions"
        />

        <SummaryCard
          label="Completion"
          value={`${summary.completionPercentage}%`}
          description="Weekly scheduling demand"
        />

        <SummaryCard
          label="Scheduled hours"
          value={Number(
            (summary.scheduledMinutes / 60).toFixed(2)
          )}
          description="Total generated session time"
        />

        <SummaryCard
          label="Athletes scheduled"
          value={summary.uniqueScheduledAthletes}
          description="Unique participating athletes"
        />
      </div>

      {/* COMPLETION STATUS */}

      <div className="space-y-3 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {summary.isComplete ? (
              <CheckCircle2 className="h-5 w-5 text-success" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-warning" />
            )}

            <h3 className="font-semibold text-foreground">
              {summary.isComplete
                ? "All requirements fulfilled"
                : "Schedule requires review"}
            </h3>
          </div>

          <span className="text-sm font-medium text-muted">
            {summary.completionPercentage}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Schedule completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.completionPercentage}
          className="h-2.5 overflow-hidden rounded-full bg-background"
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              width: `${Math.min(
                100,
                Math.max(
                  0,
                  summary.completionPercentage
                )
              )}%`,
            }}
          />
        </div>

        <p className="text-sm text-muted">
          {summary.unscheduledSessions} unscheduled
          {" · "}
          {summary.sessionsWithSoftConflicts} sessions
          with soft conflicts
          {" · "}
          {existingEventCount} existing calendar events
        </p>
      </div>

      {/* WARNINGS */}

      {warnings.length > 0 && (
        <section className="space-y-3 rounded-xl border border-warning/30 bg-warning/10 p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />

            <h3 className="font-semibold text-foreground">
              Scheduling warnings
            </h3>
          </div>

          <ul className="space-y-2 pl-6">
            {warnings.map((warning) => (
              <li
                key={warning.code}
                className="list-disc text-sm leading-relaxed text-muted"
              >
                {warning.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* GENERATED SESSIONS */}

      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">
          Proposed weekly sessions
        </h3>

        {sessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
            <CalendarDays className="mx-auto mb-3 h-8 w-8 text-muted" />

            <p className="font-medium text-foreground">
              No sessions could be generated
            </p>

            <p className="mt-2 text-sm text-muted">
              Review your scheduling requirements and
              athlete availability.
            </p>
          </div>
        ) : (
          dates.map((date) => {
            const dailySessions = sessions
              .filter(
                (session) =>
                  session.event.eventDate === date
              )
              .sort(
                (a, b) =>
                  a.startMinute - b.startMinute
              );

            return (
              <div
                key={date}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-5 py-4">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary" />

                    <h4 className="font-semibold text-foreground">
                      {formatDate(date)}
                    </h4>
                  </div>

                  <span className="text-xs text-muted">
                    {dailySessions.length} sessions
                  </span>
                </div>

                <div className="divide-y divide-border">
                  {dailySessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-foreground">
                            {session.event.title}
                          </p>

                          {session.isPreferredDay && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                              Preferred day
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-muted">
                          {formatScheduledEventType(
                            session.event.eventType
                          )}
                          {" · "}
                          Session {session.sessionNumber}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />

                            {formatTime(
                              session.event.startTime
                            )}
                            {" – "}
                            {formatTime(
                              session.event.endTime
                            )}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4" />

                            {session.athleteCount} athletes
                          </span>

                          <span>
                            {session.durationMinutes} min
                          </span>
                        </div>

                        {session.event.location && (
                          <p className="mt-2 text-sm text-muted">
                            Location: {session.event.location}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
                        {session.softConflictCount > 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                            <AlertTriangle className="h-4 w-4" />

                            {session.softConflictCount} soft
                            conflicts
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                            <CheckCircle2 className="h-4 w-4" />

                            Conflict-free
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* UNFULFILLED REQUIREMENTS */}

      {unscheduledRequirements.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold text-foreground">
            Unfulfilled requirements
          </h3>

          {unscheduledRequirements.map((requirement) => (
            <div
              key={requirement.requirementId}
              className="rounded-xl border border-warning/30 bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-semibold text-foreground">
                  {requirement.requirementName}
                </h4>

                <span className="rounded-full bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
                  {requirement.unscheduledSessions} missing
                </span>
              </div>

              <p className="mt-2 text-sm text-muted">
                {requirement.scheduledSessions} of{" "}
                {requirement.requestedSessions} sessions
                scheduled
              </p>

              <p className="mt-2 text-sm leading-relaxed text-muted">
                {requirement.message}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* REQUIREMENT BREAKDOWN */}

      {requirementResults.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="border-b border-border p-5">
            <h3 className="font-semibold text-foreground">
              Requirement breakdown
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-background text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">
                    Requirement
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Requested
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Scheduled
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {requirementResults.map((result) => (
                  <tr key={result.requirementId}>
                    <td className="px-5 py-4 font-medium text-foreground">
                      {result.requirementName}
                    </td>

                    <td className="px-5 py-4 text-muted">
                      {result.requestedSessions}
                    </td>

                    <td className="px-5 py-4 text-muted">
                      {result.scheduledSessions}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={
                          result.isFullyScheduled
                            ? "font-medium text-success"
                            : "font-medium text-warning"
                        }
                      >
                        {result.isFullyScheduled
                          ? "Complete"
                          : result.scheduledSessions > 0
                            ? "Partial"
                            : "Unscheduled"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* DRAFT NOTICE */}

      <div className="rounded-xl border border-border bg-surface p-5">
        <p className="text-sm font-semibold text-foreground">
          Preview only
        </p>

        <p className="mt-1 text-sm text-muted">
          These sessions have not been added to your
          calendar. Your existing schedule remains unchanged.
        </p>
      </div>
    </div>
  );
}
