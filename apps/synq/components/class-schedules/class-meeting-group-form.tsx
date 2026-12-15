"use client";

import { useId } from "react";

import {
  CalendarRange,
  Copy,
  Trash2,
  Clock,
} from "lucide-react";

import {
  CLASS_MEETING_TYPES,
  CLASS_WEEKDAYS,
  formatClassDuration,
  classTimeToSeconds,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassMeetingType,
} from "@repo/supabase/types/class-schedules";

import {
  getAvailableMeetingDays,
  toggleMeetingGroupDay,
} from "../../lib/class-meeting-groups";

import type {
  ClassMeetingGroup,
} from "../../lib/class-meeting-groups";

import {
  isValidClassTime,
  isValidClassDate,
} from "../../lib/class-schedule-validation";


// =========================================================
// PROPS
// =========================================================

type ClassMeetingGroupFormProps = {
  group: ClassMeetingGroup;
  index: number;

  termStartDate: string;
  termEndDate: string;

  onChange: (group: ClassMeetingGroup) => void;
  onRemove: () => void;
  onDuplicate: () => void;

  disabled?: boolean;
  canDuplicate?: boolean;
};


// =========================================================
// SHARED STYLES
// =========================================================

const inputClassName =
  "h-11 w-full min-w-0 rounded-lg border " +
  "border-border bg-background px-3 text-sm " +
  "text-foreground outline-none transition " +
  "focus:border-primary focus:ring-2 " +
  "focus:ring-primary/20 disabled:opacity-60";

const labelClassName =
  "mb-1.5 block text-sm font-medium text-foreground";


// =========================================================
// TIME INPUT NORMALIZATION
// =========================================================

function normalizeTimeInput(
  value: string
): string {
  if (!isValidClassTime(value)) {
    return "";
  }

  if (value.startsWith("24:")) {
    return "";
  }

  return value;
}


// =========================================================
// COMPONENT
// =========================================================

export function ClassMeetingGroupForm({
  group,
  index,

  termStartDate,
  termEndDate,

  onChange,
  onRemove,
  onDuplicate,

  disabled = false,
  canDuplicate = true,
}: ClassMeetingGroupFormProps) {
  const id = useId();

  const meetsEntireTerm =
    group.effectiveStartDate === termStartDate &&
    group.effectiveEndDate === termEndDate;

  const availableDays =
    getAvailableMeetingDays(
      group.effectiveStartDate,
      group.effectiveEndDate
    );

  const hasInvalidDays =
    group.daysOfWeek.some(
      (day) => !availableDays.includes(day)
    );

  const validTimes =
    isValidClassTime(group.startTime) &&
    isValidClassTime(group.endTime);

  const durationMinutes = validTimes
    ? (
        classTimeToSeconds(group.endTime) -
        classTimeToSeconds(group.startTime)
      ) / 60
    : 0;

  const hasInvalidTimes =
    validTimes && durationMinutes <= 0;

  const hasInvalidDates =
    !isValidClassDate(group.effectiveStartDate) ||
    !isValidClassDate(group.effectiveEndDate) ||
    group.effectiveStartDate < termStartDate ||
    group.effectiveEndDate > termEndDate ||
    group.effectiveEndDate < group.effectiveStartDate;


  // =======================================================
  // UPDATE GROUP
  // =======================================================

  function updateGroup(
    changes: Partial<ClassMeetingGroup>
  ) {
    onChange({
      ...group,
      ...changes,
    });
  }


  // =======================================================
  // UPDATE DATE RANGE
  // =======================================================

  function updateDateRange(
    startDate: string,
    endDate: string
  ) {
    updateGroup({
      effectiveStartDate: startDate,
      effectiveEndDate: endDate,
    });
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5"
    >
      {/* GROUP HEADER */}

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-foreground">
            Meeting group {index + 1}
          </h4>

          <p className="mt-0.5 text-xs text-muted">
            Configure recurring class meetings.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onDuplicate}
            disabled={!canDuplicate}
            title="Duplicate meeting group"
            aria-label={`Duplicate meeting group ${index + 1}`}
            className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-primary-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Copy className="size-4" />
          </button>

          <button
            type="button"
            onClick={onRemove}
            title="Remove meeting group"
            aria-label={`Remove meeting group ${index + 1}`}
            className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>


      {/* MEETING TYPE */}

      <div>
        <label
          htmlFor={`${id}-meeting-type`}
          className={labelClassName}
        >
          Meeting type
        </label>

        <select
          id={`${id}-meeting-type`}
          value={group.meetingType}
          onChange={(event) =>
            updateGroup({
              meetingType:
                event.target.value as ClassMeetingType,
            })
          }
          className={inputClassName}
        >
          {CLASS_MEETING_TYPES.map((type) => (
            <option
              key={type.value}
              value={type.value}
            >
              {type.label}
            </option>
          ))}
        </select>
      </div>


      {/* WEEKDAY SELECTOR */}

      <div>
        <p
          id={`${id}-weekdays`}
          className={labelClassName}
        >
          Meeting days
        </p>

        <div
          role="group"
          aria-labelledby={`${id}-weekdays`}
          className="grid grid-cols-7 gap-1.5"
        >
          {CLASS_WEEKDAYS.map((day) => {
            const selected =
              group.daysOfWeek.includes(day.value);

            const available =
              availableDays.includes(day.value);

            return (
              <button
                key={day.value}
                type="button"
                aria-label={day.label}
                aria-pressed={selected}
                disabled={!available && !selected}
                title={
                  available
                    ? day.label
                    : `${day.label} does not occur within the effective dates`
                }
                onClick={() =>
                  updateGroup({
                    daysOfWeek:
                      toggleMeetingGroupDay(
                        group.daysOfWeek,
                        day.value
                      ),
                  })
                }
                className={[
                  "flex h-10 min-w-0 items-center",
                  "justify-center rounded-lg border",
                  "text-xs font-semibold transition",
                  "sm:text-sm",
                  selected && !available
                    ? "border-danger bg-danger/10 text-danger"
                    : selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted hover:border-primary hover:text-primary",
                  "disabled:cursor-not-allowed disabled:opacity-40",
                ].join(" ")}
              >
                {day.shortLabel}
              </button>
            );
          })}
        </div>

        {group.daysOfWeek.length === 0 && (
          <p className="mt-2 text-xs text-danger">
            Select at least one meeting day.
          </p>
        )}

        {hasInvalidDays && (
          <p className="mt-2 text-xs text-danger">
            Remove selected weekdays that do not occur
            within the effective dates.
          </p>
        )}
      </div>


      {/* MEETING TIMES */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${id}-start-time`}
            className={labelClassName}
          >
            Start time
          </label>

          <input
            id={`${id}-start-time`}
            type="time"
            step={1}
            required
            value={normalizeTimeInput(group.startTime)}
            onChange={(event) =>
              updateGroup({
                startTime: event.target.value,
              })
            }
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor={`${id}-end-time`}
            className={labelClassName}
          >
            End time
          </label>

          <input
            id={`${id}-end-time`}
            type="time"
            step={1}
            required
            value={normalizeTimeInput(group.endTime)}
            onChange={(event) =>
              updateGroup({
                endTime: event.target.value,
              })
            }
            className={inputClassName}
          />
        </div>
      </div>

      {hasInvalidTimes && (
        <p className="text-xs text-danger">
          End time must be after start time.
        </p>
      )}


      {/* LOCATION */}

      <div>
        <label
          htmlFor={`${id}-location`}
          className={labelClassName}
        >
          Location{" "}
          <span className="font-normal text-muted">
            (optional)
          </span>
        </label>

        <input
          id={`${id}-location`}
          type="text"
          maxLength={150}
          value={group.location}
          placeholder="Building, room, or online platform"
          onChange={(event) =>
            updateGroup({
              location: event.target.value,
            })
          }
          className={inputClassName}
        />
      </div>


      {/* EFFECTIVE DATES */}

      <div className="space-y-3 rounded-lg border border-border bg-background p-3">
        <div className="flex items-center gap-2">
          <CalendarRange className="size-4 text-primary" />

          <p className="text-sm font-medium text-foreground">
            Effective dates
          </p>
        </div>

        <p className="text-xs text-muted">
          Defaults to the entire academic term. Adjust
          these dates for partial-semester courses.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${id}-start-date`}
              className={labelClassName}
            >
              Start date
            </label>

            <input
              id={`${id}-start-date`}
              type="date"
              required
              min={termStartDate}
              max={termEndDate}
              value={group.effectiveStartDate}
              onChange={(event) =>
                updateDateRange(
                  event.target.value,
                  group.effectiveEndDate
                )
              }
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor={`${id}-end-date`}
              className={labelClassName}
            >
              End date
            </label>

            <input
              id={`${id}-end-date`}
              type="date"
              required
              min={
                group.effectiveStartDate >= termStartDate &&
                group.effectiveStartDate <= termEndDate
                  ? group.effectiveStartDate
                  : termStartDate
              }
              max={termEndDate}
              value={group.effectiveEndDate}
              onChange={(event) =>
                updateDateRange(
                  group.effectiveStartDate,
                  event.target.value
                )
              }
              className={inputClassName}
            />
          </div>
        </div>

        {meetsEntireTerm ? (
          <p className="text-xs font-medium text-success">
            Meets throughout the academic term.
          </p>
        ) : (
          <button
            type="button"
            onClick={() =>
              updateDateRange(
                termStartDate,
                termEndDate
              )
            }
            className="text-xs font-semibold text-primary hover:underline"
          >
            Reset to entire academic term
          </button>
        )}

        {hasInvalidDates && (
          <p className="text-xs text-danger">
            Effective dates must fall within the
            academic term and end on or after the
            start date.
          </p>
        )}
      </div>


      {/* MEETING SUMMARY */}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted">
        <span>
          {group.daysOfWeek.length} recurring{" "}
          {group.daysOfWeek.length === 1
            ? "meeting"
            : "meetings"}
        </span>

        {validTimes && durationMinutes > 0 && (
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5" />

            {formatClassDuration(durationMinutes)}
            {" "}per meeting
          </span>
        )}
      </div>
    </fieldset>
  );
}