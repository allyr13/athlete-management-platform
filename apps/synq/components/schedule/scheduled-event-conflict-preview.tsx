"use client";

import {
  useSchedulingConflictPreview,
} from "../../hooks/use-scheduling-conflict-preview";

import type {
  ScheduledEventFormValues,
} from "../../lib/scheduled-event-validation";

import {
  SchedulingConflictPreviewPanel,
} from "./scheduling-conflict-preview";

type ScheduledEventConflictPreviewProps = {
  teamId: string;
  values: ScheduledEventFormValues;
  scheduledEventId?: string;
  disabled?: boolean;
};

export function ScheduledEventConflictPreview({
  teamId,
  values,
  scheduledEventId,
  disabled = false,
}: ScheduledEventConflictPreviewProps) {
  const result = useSchedulingConflictPreview({
    teamId,
    eventDate: values.eventDate,
    startTime: values.startTime,
    endTime: values.endTime,
    practiceGroupIds: values.practiceGroupIds,
    scheduledEventId,
    enabled: !disabled,
    debounceMs: 500,
  });

  return (
    <SchedulingConflictPreviewPanel
      result={result}
    />
  );
}