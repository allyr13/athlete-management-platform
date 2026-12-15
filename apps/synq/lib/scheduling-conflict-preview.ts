import type {
  SchedulingConflictType,
  SchedulingConflictSeverity,
  SchedulingConflictSummary,
} from "./scheduling-conflicts";


// =========================================================
// PREVIEW REQUEST
// =========================================================

export type SchedulingConflictPreviewInput = {
  eventDate: string;

  startTime: string;

  endTime: string;

  practiceGroupIds: string[];

  scheduledEventId?: string;
};


// =========================================================
// PREVIEW ATHLETE
// =========================================================

export type SchedulingConflictPreviewAthlete = {
  id: string;

  displayName: string;

  jerseyNumber: string | null;
};


// =========================================================
// PREVIEW CONFLICT
// =========================================================

export type SchedulingConflictPreviewItem = {
  id: string;

  type: SchedulingConflictType;

  severity: SchedulingConflictSeverity;

  athlete: SchedulingConflictPreviewAthlete;

  sourceId: string;

  sourceTitle: string;

  sourceDate: string;

  sourceStartMinute: number;

  sourceEndMinute: number;

  sourceLocation: string | null;

  isAllDay: boolean;

  priority: number | null;

  overlapStartMinute: number;

  overlapEndMinute: number;

  overlapMinutes: number;

  message: string;
};


// =========================================================
// ATHLETE PREVIEW RESULT
// =========================================================

export type SchedulingConflictPreviewAthleteResult = {
  athlete: SchedulingConflictPreviewAthlete;

  conflicts: SchedulingConflictPreviewItem[];

  hardConflictCount: number;

  softConflictCount: number;

  hasHardConflict: boolean;

  hasSoftConflict: boolean;

  hasPreferredTime: boolean;

  isUnblocked: boolean;

  preferenceScore: number;
};


// =========================================================
// PARTICIPANT WARNINGS
// =========================================================

export type SchedulingConflictParticipantWarnings = {
  inactiveGroupIds: string[];

  unresolvedGroupIds: string[];

  unresolvedAthleteIds: string[];

  emptyGroupIds: string[];

  hasParticipants: boolean;

  isValid: boolean;

  hasWarnings: boolean;
};


// =========================================================
// ACADEMIC COVERAGE
// =========================================================

export type SchedulingConflictPreviewAcademicCoverage = {
  date: string;

  academicTermIds: string[];

  academicTermNames: string[];

  hasAcademicTerm: boolean;
};


// =========================================================
// COMPLETE PREVIEW
// =========================================================

export type SchedulingConflictPreview = {
  teamId: string;

  eventDate: string;

  startMinute: number;

  endMinute: number;

  practiceGroupIds: string[];

  summary: SchedulingConflictSummary;

  conflicts: SchedulingConflictPreviewItem[];

  athleteResults:
    SchedulingConflictPreviewAthleteResult[];

  participantWarnings:
    SchedulingConflictParticipantWarnings;

  academicCoverage:
    SchedulingConflictPreviewAcademicCoverage;

  preferredAthleteCount: number;

  preferenceScore: number;

  isEligibleForAutomaticScheduling: boolean;
};


// =========================================================
// SERVER ACTION RESULT
// =========================================================

export type SchedulingConflictPreviewActionResult =
  | {
      success: true;

      preview: SchedulingConflictPreview;
    }
  | {
      success: false;

      error: string;
    };


// =========================================================
// PREVIEW STATUS
// =========================================================

export type SchedulingConflictPreviewStatus =
  | "idle"
  | "loading"
  | "success"
  | "error";


// =========================================================
// PREVIEW SEVERITY
// =========================================================

export type SchedulingConflictPreviewSeverity =
  | "hard"
  | "soft"
  | "warning"
  | "clear";


// =========================================================
// FORMAT MINUTE
// =========================================================

export function formatConflictPreviewMinute(
  minute: number
): string {
  if (
    !Number.isFinite(minute) ||
    minute < 0 ||
    minute > 1440
  ) {
    return "Unknown time";
  }

  const roundedMinute =
    Math.floor(minute);

  const hour =
    Math.floor(roundedMinute / 60) % 24;

  const minutes =
    roundedMinute % 60;

  const period =
    hour >= 12 ? "PM" : "AM";

  const displayHour =
    hour % 12 || 12;

  return (
    `${displayHour}:` +
    `${String(minutes).padStart(2, "0")} ` +
    period
  );
}


// =========================================================
// FORMAT TIME RANGE
// =========================================================

export function formatConflictPreviewTimeRange(
  startMinute: number,
  endMinute: number
): string {
  return (
    `${formatConflictPreviewMinute(startMinute)}` +
    ` – ` +
    `${formatConflictPreviewMinute(endMinute)}`
  );
}


// =========================================================
// FORMAT CONFLICT SOURCE TIME
// =========================================================

export function formatConflictPreviewSourceTime(
  conflict: SchedulingConflictPreviewItem
): string {
  if (conflict.isAllDay) {
    return "All day";
  }

  return formatConflictPreviewTimeRange(
    conflict.sourceStartMinute,

    conflict.sourceEndMinute
  );
}


// =========================================================
// FORMAT OVERLAP DURATION
// =========================================================

export function formatConflictPreviewDuration(
  minutes: number
): string {
  if (
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    return "0 min";
  }

  if (minutes < 1) {
    return "Less than 1 min";
  }

  const roundedMinutes =
    Math.round(minutes);

  const hours =
    Math.floor(roundedMinutes / 60);

  const remainingMinutes =
    roundedMinutes % 60;

  if (hours === 0) {
    return `${remainingMinutes} min`;
  }

  if (remainingMinutes === 0) {
    return `${hours} hr`;
  }

  return (
    `${hours} hr ` +
    `${remainingMinutes} min`
  );
}


// =========================================================
// GET PREVIEW SEVERITY
// =========================================================

export function getSchedulingConflictPreviewSeverity(
  preview: SchedulingConflictPreview
): SchedulingConflictPreviewSeverity {
  if (preview.summary.hasHardConflicts) {
    return "hard";
  }

  if (
    preview.participantWarnings.hasWarnings
  ) {
    return "warning";
  }

  if (preview.summary.hasSoftConflicts) {
    return "soft";
  }

  return "clear";
}


// =========================================================
// GET PREVIEW TITLE
// =========================================================

export function getSchedulingConflictPreviewTitle(
  preview: SchedulingConflictPreview
): string {
  const severity =
    getSchedulingConflictPreviewSeverity(
      preview
    );

  switch (severity) {
    case "hard":
      return "Scheduling conflicts detected";

    case "soft":
      return "Scheduling preferences detected";

    case "warning":
      return "Participant warnings detected";

    case "clear":
      return "No recorded scheduling conflicts";
  }
}


// =========================================================
// GET HARD CONFLICTS
// =========================================================

export function getHardConflictPreviewItems(
  preview: SchedulingConflictPreview
): SchedulingConflictPreviewItem[] {
  return preview.conflicts.filter(
    (conflict) =>
      conflict.severity === "hard"
  );
}


// =========================================================
// GET SOFT CONFLICTS
// =========================================================

export function getSoftConflictPreviewItems(
  preview: SchedulingConflictPreview
): SchedulingConflictPreviewItem[] {
  return preview.conflicts.filter(
    (conflict) =>
      conflict.severity === "soft"
  );
}


// =========================================================
// GET AFFECTED ATHLETES
// =========================================================

export function getAffectedConflictPreviewAthletes(
  preview: SchedulingConflictPreview
): SchedulingConflictPreviewAthleteResult[] {
  return preview.athleteResults.filter(
    (result) =>
      result.hasHardConflict ||
      result.hasSoftConflict
  );
}


// =========================================================
// GET BLOCKED ATHLETES
// =========================================================

export function getBlockedConflictPreviewAthletes(
  preview: SchedulingConflictPreview
): SchedulingConflictPreviewAthleteResult[] {
  return preview.athleteResults.filter(
    (result) =>
      result.hasHardConflict
  );
}


// =========================================================
// GET UNBLOCKED ATHLETES
// =========================================================

export function getUnblockedConflictPreviewAthletes(
  preview: SchedulingConflictPreview
): SchedulingConflictPreviewAthleteResult[] {
  return preview.athleteResults.filter(
    (result) =>
      result.isUnblocked
  );
}


// =========================================================
// BUILD PREVIEW REQUEST KEY
// =========================================================

export function getSchedulingConflictPreviewKey(
  teamId: string,
  input: SchedulingConflictPreviewInput
): string {
  return JSON.stringify([
    teamId,

    input.eventDate,

    input.startTime,

    input.endTime,

    [...new Set(
      input.practiceGroupIds
    )].sort(),

    input.scheduledEventId ?? null,
  ]);
}