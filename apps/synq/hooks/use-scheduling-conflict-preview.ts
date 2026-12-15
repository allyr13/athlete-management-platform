"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  scheduledEventTimeToSeconds,
} from "@repo/supabase/types/scheduled-events";

import {
  previewScheduledEventConflicts,
} from "../app/(workspace)/schedule/conflict-actions";

import {
  scheduledEventIdSchema,
  scheduledEventDateSchema,
  scheduledEventTimeSchema,
  scheduledEventPracticeGroupIdsSchema,
} from "../lib/scheduled-event-validation";

import {
  getSchedulingConflictPreviewKey,
  type SchedulingConflictPreview,
  type SchedulingConflictPreviewInput,
  type SchedulingConflictPreviewStatus,
} from "../lib/scheduling-conflict-preview";


// =========================================================
// CONSTANTS
// =========================================================

export const DEFAULT_CONFLICT_PREVIEW_DEBOUNCE = 500;


// =========================================================
// HOOK OPTIONS
// =========================================================

export type UseSchedulingConflictPreviewOptions = {
  teamId: string;

  eventDate: string;

  startTime: string;

  endTime: string;

  practiceGroupIds: readonly string[];

  scheduledEventId?: string;

  enabled?: boolean;

  debounceMs?: number;
};


// =========================================================
// INTERNAL STATE
// =========================================================

type ConflictPreviewState = {
  requestKey: string | null;

  revision: number;

  status: SchedulingConflictPreviewStatus;

  preview: SchedulingConflictPreview | null;

  error: string | null;
};


// =========================================================
// HOOK RESULT
// =========================================================

export type UseSchedulingConflictPreviewResult = {
  status: SchedulingConflictPreviewStatus;

  preview: SchedulingConflictPreview | null;

  error: string | null;

  requestKey: string;

  canEvaluate: boolean;

  isIdle: boolean;

  isLoading: boolean;

  isSuccess: boolean;

  isError: boolean;

  hasPreview: boolean;

  hasConflicts: boolean;

  hasHardConflicts: boolean;

  hasSoftConflicts: boolean;

  hasParticipantWarnings: boolean;

  hasCurrentPreview: boolean;

  refresh: () => void;

  retry: () => void;
};


// =========================================================
// INITIAL STATE
// =========================================================

function createInitialConflictPreviewState():
  ConflictPreviewState {
  return {
    requestKey: null,

    revision: -1,

    status: "idle",

    preview: null,

    error: null,
  };
}


// =========================================================
// NORMALIZE PRACTICE GROUP IDS
// =========================================================

function normalizePreviewPracticeGroupIds(
  practiceGroupIds: readonly string[]
): string[] {
  return [
    ...new Set(practiceGroupIds),
  ].sort();
}


// =========================================================
// VALIDATE PREVIEW INPUT
// =========================================================

export function canEvaluateSchedulingConflictPreview(
  teamId: string,
  input: SchedulingConflictPreviewInput
): boolean {
  if (teamId.trim().length === 0) {
    return false;
  }

  if (
    !scheduledEventDateSchema.safeParse(
      input.eventDate
    ).success
  ) {
    return false;
  }

  if (
    !scheduledEventTimeSchema.safeParse(
      input.startTime
    ).success
  ) {
    return false;
  }

  if (
    !scheduledEventTimeSchema.safeParse(
      input.endTime
    ).success
  ) {
    return false;
  }

  if (
    !scheduledEventPracticeGroupIdsSchema
      .safeParse(
        input.practiceGroupIds
      ).success
  ) {
    return false;
  }

  if (
    input.scheduledEventId !== undefined &&

    !scheduledEventIdSchema.safeParse(
      input.scheduledEventId
    ).success
  ) {
    return false;
  }

  const startSeconds =
    scheduledEventTimeToSeconds(
      input.startTime
    );

  const endSeconds =
    scheduledEventTimeToSeconds(
      input.endTime
    );

  return endSeconds > startSeconds;
}


// =========================================================
// CONFLICT PREVIEW HOOK
// =========================================================

export function useSchedulingConflictPreview(
  options: UseSchedulingConflictPreviewOptions
): UseSchedulingConflictPreviewResult {
  const {
    teamId,

    eventDate,

    startTime,

    endTime,

    practiceGroupIds,

    scheduledEventId,

    enabled = true,

    debounceMs =
      DEFAULT_CONFLICT_PREVIEW_DEBOUNCE,
  } = options;


  // =======================================================
  // STABLE PRACTICE GROUP SELECTION
  // =======================================================

  // Use a stable string representation so
  // a new array reference does not trigger
  // an unnecessary conflict evaluation.

  const practiceGroupKey =
    JSON.stringify(
      normalizePreviewPracticeGroupIds(
        practiceGroupIds
      )
    );

  const normalizedPracticeGroupIds =
    useMemo(
      () =>
        JSON.parse(
          practiceGroupKey
        ) as string[],

      [practiceGroupKey]
    );


  // =======================================================
  // BUILD PREVIEW INPUT
  // =======================================================

  const input =
    useMemo<SchedulingConflictPreviewInput>(
      () => ({
        eventDate,

        startTime,

        endTime,

        practiceGroupIds:
          normalizedPracticeGroupIds,

        ...(scheduledEventId !== undefined
          ? {
              scheduledEventId,
            }
          : {}),
      }),

      [
        eventDate,

        startTime,

        endTime,

        normalizedPracticeGroupIds,

        scheduledEventId,
      ]
    );


  // =======================================================
  // BUILD REQUEST KEY
  // =======================================================

  const requestKey =
    useMemo(
      () =>
        getSchedulingConflictPreviewKey(
          teamId,

          input
        ),

      [
        teamId,

        input,
      ]
    );


  // =======================================================
  // VALIDATE CURRENT INPUT
  // =======================================================

  const canEvaluate =
    useMemo(
      () =>
        enabled &&

        canEvaluateSchedulingConflictPreview(
          teamId,

          input
        ),

      [
        enabled,

        teamId,

        input,
      ]
    );


  // =======================================================
  // STATE
  // =======================================================

  const [state, setState] =
    useState<ConflictPreviewState>(
      createInitialConflictPreviewState
    );

  const [revision, setRevision] =
    useState(0);


  // =======================================================
  // REQUEST TRACKING
  // =======================================================

  const requestSequenceRef =
    useRef(0);


  // =======================================================
  // REFRESH PREVIEW
  // =======================================================

  const refresh = useCallback(() => {
    // Immediately invalidate any request
    // that is currently in progress.

    requestSequenceRef.current += 1;

    setRevision(
      (previous) => previous + 1
    );
  }, []);


  // =======================================================
  // RETRY PREVIEW
  // =======================================================

  const retry = refresh;


  // =======================================================
  // NORMALIZE DEBOUNCE
  // =======================================================

  const delay =
    Number.isFinite(debounceMs)
      ? Math.max(0, debounceMs)
      : DEFAULT_CONFLICT_PREVIEW_DEBOUNCE;


  // =======================================================
  // AUTOMATIC CONFLICT EVALUATION
  // =======================================================

  useEffect(() => {
    const requestSequence =
      ++requestSequenceRef.current;

    let cancelled = false;

    function isCurrentRequest(): boolean {
      return (
        !cancelled &&

        requestSequenceRef.current ===
          requestSequence
      );
    }

    // Do not evaluate incomplete or
    // invalid scheduling inputs.

    if (!canEvaluate) {
      return () => {
        cancelled = true;
      };
    }

    // Wait briefly before making the
    // server request.

    const timeout = setTimeout(() => {
      if (!isCurrentRequest()) {
        return;
      }

      setState({
        requestKey,

        revision,

        status: "loading",

        preview: null,

        error: null,
      });

      async function evaluate() {
        try {
          const result =
            await previewScheduledEventConflicts(
              teamId,

              input
            );

          // Ignore responses from outdated
          // or cancelled requests.

          if (!isCurrentRequest()) {
            return;
          }

          if (!result.success) {
            setState({
              requestKey,

              revision,

              status: "error",

              preview: null,

              error: result.error,
            });

            return;
          }

          setState({
            requestKey,

            revision,

            status: "success",

            preview: result.preview,

            error: null,
          });
        } catch {
          if (!isCurrentRequest()) {
            return;
          }

          setState({
            requestKey,

            revision,

            status: "error",

            preview: null,

            error:
              "Unable to evaluate scheduling " +
              "conflicts. Please try again.",
          });
        }
      }

      void evaluate();
    }, delay);

    // Cancel pending timers and invalidate
    // responses when the input changes or
    // the component unmounts.

    return () => {
      cancelled = true;

      clearTimeout(timeout);
    };
  }, [
    canEvaluate,

    teamId,

    input,

    requestKey,

    revision,

    delay,
  ]);


  // =======================================================
  // DETERMINE WHETHER STATE IS CURRENT
  // =======================================================

  const isCurrentState =
    canEvaluate &&

    state.requestKey === requestKey &&

    state.revision === revision;


  // =======================================================
  // DERIVE CURRENT STATUS
  // =======================================================

  const status:
    SchedulingConflictPreviewStatus =
      !canEvaluate
        ? "idle"
        : !isCurrentState
          ? "loading"
          : state.status;


  // =======================================================
  // DERIVE CURRENT PREVIEW
  // =======================================================

  const preview =
    isCurrentState &&
    status === "success"
      ? state.preview
      : null;

  const error =
    isCurrentState &&
    status === "error"
      ? state.error
      : null;


  // =======================================================
  // RETURN HOOK RESULT
  // =======================================================

  return {
    status,

    preview,

    error,

    requestKey,

    canEvaluate,

    isIdle:
      status === "idle",

    isLoading:
      status === "loading",

    isSuccess:
      status === "success",

    isError:
      status === "error",

    hasPreview:
      preview !== null,

    hasConflicts:
      preview?.summary.hasConflicts ??
      false,

    hasHardConflicts:
      preview?.summary.hasHardConflicts ??
      false,

    hasSoftConflicts:
      preview?.summary.hasSoftConflicts ??
      false,

    hasParticipantWarnings:
      preview?.participantWarnings
        .hasWarnings ?? false,

    hasCurrentPreview:
      isCurrentState &&
      status === "success" &&
      preview !== null,

    refresh,

    retry,
  };
}