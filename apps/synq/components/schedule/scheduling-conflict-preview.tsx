"use client";

import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  RefreshCw,
  Users,
} from "lucide-react";

import type {
  UseSchedulingConflictPreviewResult,
} from "../../hooks/use-scheduling-conflict-preview";

import {
  formatConflictPreviewSourceTime,
  formatConflictPreviewDuration,
  getSchedulingConflictPreviewTitle,
  getSchedulingConflictPreviewSeverity,
  getHardConflictPreviewItems,
  getSoftConflictPreviewItems,
  type SchedulingConflictPreview,
  type SchedulingConflictPreviewItem,
} from "../../lib/scheduling-conflict-preview";


// =========================================================
// COMPONENT PROPS
// =========================================================

type SchedulingConflictPreviewProps = {
  result: UseSchedulingConflictPreviewResult;

  className?: string;
};


// =========================================================
// CONFLICT ICON
// =========================================================

function ConflictIcon({
  type,
}: {
  type: SchedulingConflictPreviewItem["type"];
}) {
  switch (type) {
    case "academic":
      return (
        <GraduationCap className="h-4 w-4 shrink-0" />
      );

    case "scheduled_event":
      return (
        <CalendarDays className="h-4 w-4 shrink-0" />
      );

    case "unavailable":
    case "avoid":
      return (
        <Clock className="h-4 w-4 shrink-0" />
      );

    default:
      return (
        <AlertCircle className="h-4 w-4 shrink-0" />
      );
  }
}


// =========================================================
// CONFLICT TYPE LABEL
// =========================================================

function getConflictTypeLabel(
  type: SchedulingConflictPreviewItem["type"]
): string {
  switch (type) {
    case "academic":
      return "Academic conflict";

    case "unavailable":
      return "Unavailable";

    case "scheduled_event":
      return "Overlapping event";

    case "avoid":
      return "Scheduling preference";

    default:
      return "Scheduling conflict";
  }
}


// =========================================================
// CONFLICT ITEM
// =========================================================

function ConflictItem({
  conflict,
}: {
  conflict: SchedulingConflictPreviewItem;
}) {
  const isHard =
    conflict.severity === "hard";

  return (
    <div
      className="
        flex items-start gap-3
        rounded-lg border border-border
        bg-surface p-3
      "
    >
      <div
        className={
          isHard
            ? "mt-0.5 text-danger"
            : "mt-0.5 text-warning"
        }
      >
        <ConflictIcon type={conflict.type} />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">
            {conflict.athlete.displayName}
          </p>

          {conflict.athlete.jerseyNumber !== null && (
            <span className="text-xs text-muted">
              #{conflict.athlete.jerseyNumber}
            </span>
          )}
        </div>

        <p className="break-words text-sm">
          {conflict.sourceTitle}
        </p>

        <p className="text-xs text-muted">
          {formatConflictPreviewSourceTime(
            conflict
          )}
        </p>

        {conflict.sourceLocation && (
          <p className="break-words text-xs text-muted">
            {conflict.sourceLocation}
          </p>
        )}

        <p className="text-xs text-muted">
          {formatConflictPreviewDuration(
            conflict.overlapMinutes
          )}{" "}
          overlap
        </p>

        <p
          className={
            isHard
              ? "text-xs font-medium text-danger"
              : "text-xs font-medium text-warning"
          }
        >
          {getConflictTypeLabel(conflict.type)}
        </p>
      </div>
    </div>
  );
}


// =========================================================
// CONFLICT SECTION
// =========================================================

function ConflictSection({
  title,
  conflicts,
  severity,
}: {
  title: string;

  conflicts: SchedulingConflictPreviewItem[];

  severity: "hard" | "soft";
}) {
  if (conflicts.length === 0) {
    return null;
  }

  const athleteCount = new Set(
    conflicts.map(
      (conflict) => conflict.athlete.id
    )
  ).size;

  return (
    <details
      className="space-y-3"
      open={severity === "hard"}
    >
      <summary
        className={`
          cursor-pointer text-sm font-semibold
          ${
            severity === "hard"
              ? "text-danger"
              : "text-warning"
          }
        `}
      >
        {title} · {athleteCount}{" "}
        {athleteCount === 1
          ? "athlete"
          : "athletes"}
      </summary>

      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {conflicts.map((conflict) => (
          <ConflictItem
            key={conflict.id}
            conflict={conflict}
          />
        ))}
      </div>
    </details>
  );
}


// =========================================================
// PARTICIPANT SUMMARY
// =========================================================

function ParticipantSummary({
  preview,
}: {
  preview: SchedulingConflictPreview;
}) {
  const { summary } = preview;

  const availabilityPercentage =
    Math.min(
      100,
      Math.max(
        0,
        summary.availabilityPercentage
      )
    );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-surface p-3">
          <p className="text-xs text-muted">
            Participants
          </p>

          <p className="mt-1 text-xl font-semibold">
            {summary.totalAthletes}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-3">
          <p className="text-xs text-muted">
            Unblocked
          </p>

          <p className="mt-1 text-xl font-semibold text-success">
            {summary.unblockedAthleteCount}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-3">
          <p className="text-xs text-muted">
            Availability
          </p>

          <p className="mt-1 text-xl font-semibold">
            {summary.hasParticipants
              ? `${Math.round(
                  availabilityPercentage
                )}%`
              : "—"}
          </p>
        </div>
      </div>

      {summary.hasParticipants && (
        <div
          role="progressbar"
          aria-label="Athletes without recorded hard conflicts"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={availabilityPercentage}
          className="
            h-2 w-full overflow-hidden
            rounded-full bg-danger/20
          "
        >
          <div
            className="
              h-full rounded-full
              bg-success transition-all
            "
            style={{
              width: `${availabilityPercentage}%`,
            }}
          />
        </div>
      )}

      <p className="text-xs text-muted">
        Availability reflects recorded hard
        conflicts only. Soft preferences do not
        reduce availability.
      </p>
    </div>
  );
}


// =========================================================
// PARTICIPANT WARNINGS
// =========================================================

function ParticipantWarnings({
  preview,
}: {
  preview: SchedulingConflictPreview;
}) {
  const warnings =
    preview.participantWarnings;

  if (!warnings.hasWarnings) {
    return null;
  }

  return (
    <div
      className="
        flex items-start gap-2
        rounded-lg border border-warning/30
        bg-warning/5 p-3
      "
    >
      <Users className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

      <div className="space-y-1">
        <p className="text-sm font-semibold text-warning">
          Participant warnings
        </p>

        {!warnings.hasParticipants && (
          <p className="text-xs text-muted">
            No athletes are assigned to the
            selected practice groups.
          </p>
        )}

        {warnings.emptyGroupIds.length > 0 && (
          <p className="text-xs text-muted">
            {warnings.emptyGroupIds.length} selected
            practice group(s) have no current athletes.
          </p>
        )}

        {warnings.inactiveGroupIds.length > 0 && (
          <p className="text-xs text-muted">
            {warnings.inactiveGroupIds.length} selected
            practice group(s) are inactive.
          </p>
        )}

        {warnings.unresolvedGroupIds.length > 0 && (
          <p className="text-xs text-muted">
            {warnings.unresolvedGroupIds.length} selected
            practice group(s) could not be resolved.
          </p>
        )}

        {warnings.unresolvedAthleteIds.length > 0 && (
          <p className="text-xs text-muted">
            {warnings.unresolvedAthleteIds.length} athlete(s)
            could not be resolved.
          </p>
        )}
      </div>
    </div>
  );
}


// =========================================================
// ACADEMIC COVERAGE
// =========================================================

function AcademicCoverage({
  preview,
}: {
  preview: SchedulingConflictPreview;
}) {
  const coverage =
    preview.academicCoverage;

  if (coverage.hasAcademicTerm) {
    return (
      <div className="flex items-start gap-2 text-xs text-muted">
        <GraduationCap className="mt-0.5 h-4 w-4 shrink-0" />

        <div className="space-y-1">
          <p>
            Academic terms:{" "}
            {coverage.academicTermNames.join(", ")}
          </p>

          <p>
            Results are based on recorded class
            schedules and availability rules.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="
        flex items-start gap-2
        rounded-lg border border-warning/30
        bg-warning/5 p-3
      "
    >
      <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

      <div className="space-y-1">
        <p className="text-sm font-semibold text-warning">
          Outside recorded academic terms
        </p>

        <p className="text-xs text-muted">
          No academic term covers this date.
          Availability rules and overlapping
          scheduled events are still evaluated.
        </p>
      </div>
    </div>
  );
}


// =========================================================
// SUCCESSFUL PREVIEW
// =========================================================

function SuccessfulPreview({
  preview,
  onRefresh,
}: {
  preview: SchedulingConflictPreview;

  onRefresh: () => void;
}) {
  const severity =
    getSchedulingConflictPreviewSeverity(
      preview
    );

  const title =
    getSchedulingConflictPreviewTitle(
      preview
    );

  const hardConflicts =
    getHardConflictPreviewItems(
      preview
    );

  const softConflicts =
    getSoftConflictPreviewItems(
      preview
    );

  const statusColor =
    severity === "hard"
      ? "text-danger"
      : severity === "soft" ||
          severity === "warning"
        ? "text-warning"
        : "text-success";

  const StatusIcon =
    severity === "hard"
      ? AlertCircle
      : severity === "soft" ||
          severity === "warning"
        ? AlertTriangle
        : CheckCircle2;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <StatusIcon
            className={`h-5 w-5 shrink-0 ${statusColor}`}
          />

          <h3 className={`text-sm font-semibold ${statusColor}`}>
            {title}
          </h3>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh conflict evaluation"
          title="Refresh conflict evaluation"
          className="
            rounded-md p-2 text-muted
            transition-colors
            hover:bg-primary/10
            hover:text-primary
          "
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <ParticipantSummary preview={preview} />

      <ParticipantWarnings preview={preview} />

      <ConflictSection
        title="Hard conflicts"
        conflicts={hardConflicts}
        severity="hard"
      />

      <ConflictSection
        title="Soft conflicts"
        conflicts={softConflicts}
        severity="soft"
      />

      {preview.preferredAthleteCount > 0 && (
        <div
          className="
            flex items-center gap-2
            rounded-lg border border-success/30
            bg-success/5 p-3
          "
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />

          <p className="text-xs text-success">
            {preview.preferredAthleteCount}{" "}
            {preview.preferredAthleteCount === 1
              ? "athlete has"
              : "athletes have"}{" "}
            a matching preferred scheduling time
            and no recorded hard conflicts.
          </p>
        </div>
      )}

      <AcademicCoverage preview={preview} />

      {preview.summary.hasHardConflicts && (
        <div className="border-t border-border pt-3">
          <p className="text-xs text-muted">
            You may still manually schedule this
            event. Review the recorded conflicts
            before proceeding.
          </p>
        </div>
      )}

      {!preview.summary.hasConflicts &&
        !preview.participantWarnings.hasWarnings && (
          <p className="text-xs text-muted">
            No recorded conflicts were found.
            This does not guarantee that every
            athlete is available.
          </p>
        )}
    </div>
  );
}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function SchedulingConflictPreviewPanel({
  result,
  className = "",
}: SchedulingConflictPreviewProps) {
  return (
    <section
      aria-label="Scheduling conflict preview"
      aria-busy={result.isLoading}
      className={`
        space-y-4 rounded-xl
        border border-border
        bg-background p-4
        ${className}
      `}
    >
      <div className="flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-primary" />

        <h2 className="text-sm font-semibold">
          Conflict preview
        </h2>
      </div>

      {/* Idle state */}

      {result.isIdle && (
        <div
          className="
            flex items-start gap-3
            rounded-lg border border-dashed
            border-border p-3
          "
        >
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

          <div className="space-y-1">
            <p className="text-sm font-medium">
              Ready to evaluate
            </p>

            <p className="text-xs text-muted">
              Select a valid date, time range,
              and at least one practice group
              to check for scheduling conflicts.
            </p>
          </div>
        </div>
      )}

      {/* Loading state */}

      {result.isLoading && (
        <div
          role="status"
          className="
            flex items-start gap-3
            rounded-lg border border-border
            bg-surface p-3
          "
        >
          <Loader2
            className="
              mt-0.5 h-5 w-5 shrink-0
              animate-spin text-primary
            "
          />

          <div className="space-y-1">
            <p className="text-sm font-medium">
              Checking scheduling conflicts
            </p>

            <p className="text-xs text-muted">
              Evaluating academic commitments,
              availability rules, and existing
              scheduled events.
            </p>
          </div>
        </div>
      )}

      {/* Error state */}

      {result.isError && (
        <div
          role="alert"
          className="
            space-y-3 rounded-lg
            border border-danger/30
            bg-danger/5 p-3
          "
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />

            <div className="space-y-1">
              <p className="text-sm font-semibold text-danger">
                Conflict evaluation failed
              </p>

              <p className="text-xs text-muted">
                {result.error ??
                  "Unable to evaluate scheduling conflicts."}
              </p>

              <p className="text-xs text-muted">
                The current conflict status
                is unknown.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={result.retry}
            className="
              inline-flex items-center gap-2
              rounded-md border border-border
              bg-surface px-3 py-2
              text-xs font-medium
              transition-colors
              hover:bg-primary/10
            "
          >
            <RefreshCw className="h-3.5 w-3.5" />

            Retry evaluation
          </button>
        </div>
      )}

      {/* Successful evaluation */}

      {result.isSuccess &&
        result.preview &&
        result.hasCurrentPreview && (
          <SuccessfulPreview
            preview={result.preview}
            onRefresh={result.refresh}
          />
        )}
    </section>
  );
}