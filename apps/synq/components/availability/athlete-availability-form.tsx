"use client";

import { useId } from "react";

import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  Info,
} from "lucide-react";

import {
  CLASS_WEEKDAYS,
  formatClassDuration,
} from "@repo/supabase/types/class-schedules";

import {
  AVAILABILITY_TYPES,
  AVAILABILITY_RECURRENCE_TYPES,
  AVAILABILITY_PRIORITIES,
  isAvailabilityPriority,
  isAvailabilityRecurrenceType,
} from "@repo/supabase/types/athlete-availability";

import type {
  AvailabilityType,
} from "@repo/supabase/types/athlete-availability";

import {
  getAvailableAvailabilityWeekdays,
  getAvailabilityFormSummary,
  updateAvailabilityType,
  updateAvailabilityRecurrence,
  toggleAvailabilityWeekday,
  selectAllAvailabilityWeekdays,
  clearAvailabilityWeekdays,
  updateAvailabilityAllDay,
  updateAvailabilityStartDate,
  updateAvailabilityEndDate,
  applyAvailabilityDateRange,
  validateAvailabilityForm,
} from "../../lib/athlete-availability-form";

import type {
  AvailabilityFormValues,
  AvailabilityFormMode,
} from "../../lib/athlete-availability-form";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AthleteAvailabilityFormProps = {
  values: AvailabilityFormValues;

  mode: AvailabilityFormMode;

  onChange: (
    values: AvailabilityFormValues
  ) => void;

  academicTerm?: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;

  disabled?: boolean;
};


// =========================================================
// SHARED FIELD STYLES
// =========================================================

const FIELD_CLASS_NAME = `
  w-full rounded-lg border border-border
  bg-background px-3 py-2.5
  text-sm text-foreground
  outline-none transition-colors
  focus:border-primary
  focus:ring-2 focus:ring-primary/20
  disabled:cursor-not-allowed
  disabled:opacity-60
`;

const LABEL_CLASS_NAME = `
  block text-sm font-medium text-foreground
`;

const SECTION_CLASS_NAME = `
  space-y-4 border-t border-border pt-5
`;


// =========================================================
// AVAILABILITY TYPE CONFIGURATION
// =========================================================

const AVAILABILITY_TYPE_CONFIG = {

  unavailable: {
    icon: Ban,

    description:
      "Prevents scheduling during this period.",

    selectedClassName:
      "border-danger bg-danger/5 ring-1 ring-danger",

    iconClassName:
      "text-danger",
  },

  preferred: {
    icon: CheckCircle2,

    description:
      "Prioritizes this period when scheduling.",

    selectedClassName:
      "border-success bg-success/5 ring-1 ring-success",

    iconClassName:
      "text-success",
  },

  avoid: {
    icon: AlertTriangle,

    description:
      "Discourages scheduling during this period.",

    selectedClassName:
      "border-warning bg-warning/5 ring-1 ring-warning",

    iconClassName:
      "text-warning",
  },

} satisfies Record<
  AvailabilityType,
  {
    icon: typeof Ban;
    description: string;
    selectedClassName: string;
    iconClassName: string;
  }
>;


// =========================================================
// NORMALIZE TIME INPUT
// =========================================================

function getTimeInputValue(
  value: string | null
): string {

  if (value === null) {
    return "";
  }

  // Native time inputs do not support 24:00.

  if (
    value === "24:00" ||
    value.startsWith("24:00:")
  ) {
    return "";
  }

  return value;

}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function AthleteAvailabilityForm({

  values,

  mode,

  onChange,

  academicTerm = null,

  disabled = false,

}: AthleteAvailabilityFormProps) {

  const formId = useId();

  const availableWeekdays =
    getAvailableAvailabilityWeekdays(

      values.effectiveStartDate,

      values.effectiveEndDate

    );

  const summary =
    getAvailabilityFormSummary(

      values,

      mode

    );

  const validation =
    validateAvailabilityForm(

      values,

      mode

    );

  const isWeekly =
    values.recurrenceType === "weekly";

  const isOneTime =
    values.recurrenceType === "one_time";

  const isUnavailable =
    values.availabilityType === "unavailable";

  const hasUnsupportedTime =

    !values.isAllDay &&

    (
      values.startTime?.startsWith("24:") ||
      values.endTime?.startsWith("24:")
    );


  return (

    <fieldset

      disabled={disabled}

      className="min-w-0 space-y-5"

    >

      {/* ============================================= */}
      {/* BASIC INFORMATION */}
      {/* ============================================= */}

      <section className="space-y-4">

        <div>

          <label

            htmlFor={`${formId}-title`}

            className={LABEL_CLASS_NAME}

          >

            Availability title

            <span className="ml-1 text-danger">
              *
            </span>

          </label>

          <input

            id={`${formId}-title`}

            type="text"

            required

            maxLength={150}

            value={values.title}

            placeholder="e.g. Physical therapy"

            onChange={(event) =>

              onChange({

                ...values,

                title: event.target.value,

              })

            }

            className={`${FIELD_CLASS_NAME} mt-1.5`}

          />

          <p className="mt-1 text-xs text-muted">

            {values.title.length}/150 characters

          </p>

        </div>


        {/* DESCRIPTION */}

        <div>

          <label

            htmlFor={`${formId}-description`}

            className={LABEL_CLASS_NAME}

          >

            Description

            <span className="ml-1 font-normal text-muted">
              (optional)
            </span>

          </label>

          <textarea

            id={`${formId}-description`}

            rows={3}

            maxLength={2000}

            value={values.description}

            placeholder="Additional scheduling information..."

            onChange={(event) =>

              onChange({

                ...values,

                description: event.target.value,

              })

            }

            className={`${FIELD_CLASS_NAME} mt-1.5 resize-y`}

          />

          <p className="mt-1 text-xs text-muted">

            {values.description.length}/2000 characters

          </p>

        </div>

      </section>


      {/* ============================================= */}
      {/* AVAILABILITY TYPE */}
      {/* ============================================= */}

      <section className={SECTION_CLASS_NAME}>

        <div>

          <h3 className="text-sm font-semibold text-foreground">

            Availability type

          </h3>

          <p className="mt-1 text-xs text-muted">

            Determine how this rule affects scheduling.

          </p>

        </div>

        <div className="grid gap-2">

          {AVAILABILITY_TYPES.map((type) => {

            const config =
              AVAILABILITY_TYPE_CONFIG[type.value];

            const Icon = config.icon;

            const isSelected =
              values.availabilityType === type.value;

            return (

              <button

                key={type.value}

                type="button"

                aria-pressed={isSelected}

                onClick={() =>

                  onChange(

                    updateAvailabilityType(

                      values,

                      type.value

                    )

                  )

                }

                className={`
                  flex w-full items-center gap-3
                  rounded-xl border p-3 text-left
                  transition-colors
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                  ${
                    isSelected

                      ? config.selectedClassName

                      : "border-border bg-surface hover:bg-background"
                  }
                `}

              >

                <div className={`
                  flex h-10 w-10 shrink-0
                  items-center justify-center
                  rounded-lg bg-background
                  ${config.iconClassName}
                `}>

                  <Icon className="h-5 w-5" />

                </div>

                <div className="min-w-0 flex-1">

                  <p className="text-sm font-semibold text-foreground">

                    {type.label}

                  </p>

                  <p className="mt-0.5 text-xs text-muted">

                    {config.description}

                  </p>

                </div>

                <div className={`
                  flex h-5 w-5 shrink-0
                  items-center justify-center
                  rounded-full border
                  ${
                    isSelected

                      ? "border-primary bg-primary text-primary-foreground"

                      : "border-border"
                  }
                `}>

                  {isSelected && (

                    <CheckCircle2 className="h-3.5 w-3.5" />

                  )}

                </div>

              </button>

            );

          })}

        </div>

      </section>


      {/* ============================================= */}
      {/* RECURRENCE */}
      {/* ============================================= */}

      <section className={SECTION_CLASS_NAME}>

        <div className="flex items-start gap-2">

          <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

          <div>

            <h3 className="text-sm font-semibold text-foreground">

              Recurrence

            </h3>

            <p className="mt-1 text-xs text-muted">

              Configure how often this availability rule repeats.

            </p>

          </div>

        </div>

        <div>

          <label

            htmlFor={`${formId}-recurrence`}

            className={LABEL_CLASS_NAME}

          >

            Repeat frequency

          </label>

          <select

            id={`${formId}-recurrence`}

            value={values.recurrenceType}

            onChange={(event) => {

              const recurrence =
                event.target.value;

              if (

                isAvailabilityRecurrenceType(
                  recurrence
                )

              ) {

                onChange(

                  updateAvailabilityRecurrence(

                    values,

                    recurrence,

                    mode

                  )

                );

              }

            }}

            className={`${FIELD_CLASS_NAME} mt-1.5`}

          >

            {AVAILABILITY_RECURRENCE_TYPES.map(

              (recurrence) => (

                <option

                  key={recurrence.value}

                  value={recurrence.value}

                >

                  {recurrence.label}

                </option>

              )

            )}

          </select>

        </div>


        {/* WEEKDAY SELECTION */}

        {isWeekly && (

          <div className="space-y-3">

            <div className="flex flex-wrap items-center justify-between gap-2">

              <p className={LABEL_CLASS_NAME}>

                Repeat on

              </p>

              {mode === "create" && (

                <div className="flex items-center gap-3">

                  <button

                    type="button"

                    disabled={availableWeekdays.length === 0}

                    onClick={() =>

                      onChange(

                        selectAllAvailabilityWeekdays(
                          values
                        )

                      )

                    }

                    className="
                      text-xs font-medium text-primary
                      hover:underline
                      disabled:opacity-50
                    "

                  >

                    Select all

                  </button>

                  <button

                    type="button"

                    disabled={values.daysOfWeek.length === 0}

                    onClick={() =>

                      onChange(

                        clearAvailabilityWeekdays(
                          values
                        )

                      )

                    }

                    className="
                      text-xs font-medium text-muted
                      hover:text-foreground
                      disabled:opacity-50
                    "

                  >

                    Clear

                  </button>

                </div>

              )}

            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">

              {CLASS_WEEKDAYS.map((day) => {

                const isSelected =
                  values.daysOfWeek.includes(
                    day.value
                  );

                const isAvailable =
                  availableWeekdays.includes(
                    day.value
                  );

                return (

                  <button

                    key={day.value}

                    type="button"

                    aria-label={day.label}

                    aria-pressed={isSelected}

                    title={

                      isAvailable

                        ? day.label

                        : `${day.label} does not occur within the effective dates`

                    }

                    disabled={
                      !isAvailable && !isSelected
                    }

                    onClick={() =>

                      onChange(

                        toggleAvailabilityWeekday(

                          values,

                          day.value,

                          mode

                        )

                      )

                    }

                    className={`
                      flex min-h-11 items-center
                      justify-center rounded-lg border
                      px-1 py-2 text-xs font-medium
                      transition-colors sm:text-sm
                      disabled:cursor-not-allowed
                      disabled:opacity-35
                      ${
                        isSelected

                          ? isAvailable

                            ? "border-primary bg-primary text-primary-foreground"

                            : "border-danger bg-danger/10 text-danger"

                          : "border-border bg-background text-muted hover:border-primary hover:text-foreground"
                      }
                    `}

                  >

                    {day.shortLabel}

                  </button>

                );

              })}

            </div>

            <p className="text-xs text-muted">

              {mode === "create"

                ? "Each selected weekday creates a separate availability rule."

                : "You are editing one existing rule. Select one weekday."}

            </p>

            {availableWeekdays.length < 7 && (

              <div className="
                flex items-start gap-2
                rounded-lg border border-border
                bg-background p-3
              ">

                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

                <p className="text-xs text-muted">

                  Only weekdays occurring within the effective
                  date range can be selected. Extend the date
                  range to enable additional weekdays.

                </p>

              </div>

            )}

          </div>

        )}

      </section>


      {/* ============================================= */}
      {/* TIME CONFIGURATION */}
      {/* ============================================= */}

      <section className={SECTION_CLASS_NAME}>

        <div className="flex items-start gap-2">

          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

          <div>

            <h3 className="text-sm font-semibold text-foreground">

              Time configuration

            </h3>

            <p className="mt-1 text-xs text-muted">

              Set the time window affected by this rule.

            </p>

          </div>

        </div>

        <label className="
          flex cursor-pointer items-center gap-3
          rounded-xl border border-border
          bg-background p-3
        ">

          <input

            type="checkbox"

            checked={values.isAllDay}

            onChange={(event) =>

              onChange(

                updateAvailabilityAllDay(

                  values,

                  event.target.checked

                )

              )

            }

            className="
              h-4 w-4 shrink-0
              accent-primary
            "

          />

          <div>

            <p className="text-sm font-medium text-foreground">

              All-day rule

            </p>

            <p className="mt-0.5 text-xs text-muted">

              Applies to the entire selected calendar day.

            </p>

          </div>

        </label>


        {/* TIMED AVAILABILITY */}

        {!values.isAllDay && (

          <div className="grid gap-4 sm:grid-cols-2">

            <div>

              <label

                htmlFor={`${formId}-start-time`}

                className={LABEL_CLASS_NAME}

              >

                Start time

              </label>

              <input

                id={`${formId}-start-time`}

                type="time"

                step={1}

                required

                value={getTimeInputValue(
                  values.startTime
                )}

                onChange={(event) =>

                  onChange({

                    ...values,

                    startTime:
                      event.target.value || null,

                  })

                }

                className={`${FIELD_CLASS_NAME} mt-1.5`}

              />

            </div>

            <div>

              <label

                htmlFor={`${formId}-end-time`}

                className={LABEL_CLASS_NAME}

              >

                End time

              </label>

              <input

                id={`${formId}-end-time`}

                type="time"

                step={1}

                required

                value={getTimeInputValue(
                  values.endTime
                )}

                onChange={(event) =>

                  onChange({

                    ...values,

                    endTime:
                      event.target.value || null,

                  })

                }

                className={`${FIELD_CLASS_NAME} mt-1.5`}

              />

            </div>

          </div>

        )}

        {hasUnsupportedTime && (

          <div className="
            flex items-start gap-2
            rounded-lg border border-warning/30
            bg-warning/5 p-3
          ">

            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

            <p className="text-xs text-muted">

              This rule contains a midnight boundary
              (24:00) that cannot be displayed by the
              browser time input. Its stored value is
              preserved until you change the time.

            </p>

          </div>

        )}

        {!values.isAllDay && (

          <p className="text-xs text-muted">

            Start and end times must occur on the same day.
            Overnight commitments require separate rules.

          </p>

        )}

      </section>


      {/* ============================================= */}
      {/* EFFECTIVE DATES */}
      {/* ============================================= */}

      <section className={SECTION_CLASS_NAME}>

        <div className="flex flex-wrap items-start justify-between gap-3">

          <div className="flex items-start gap-2">

            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

            <div>

              <h3 className="text-sm font-semibold text-foreground">

                Effective dates

              </h3>

              <p className="mt-1 text-xs text-muted">

                Choose when this rule applies.

              </p>

            </div>

          </div>

          {academicTerm && !isOneTime && (

            <button

              type="button"

              onClick={() =>

                onChange(

                  applyAvailabilityDateRange(

                    values,

                    academicTerm.startDate,

                    academicTerm.endDate,

                    mode

                  )

                )

              }

              className="
                inline-flex items-center gap-1.5
                rounded-lg border border-border
                bg-surface px-3 py-2
                text-xs font-medium text-foreground
                transition-colors
                hover:border-primary hover:text-primary
                disabled:opacity-50
              "

            >

              <CalendarRange className="h-3.5 w-3.5" />

              Use academic term

            </button>

          )}

        </div>

        <div className={`
          grid gap-4
          ${isOneTime ? "" : "sm:grid-cols-2"}
        `}>

          <div>

            <label

              htmlFor={`${formId}-start-date`}

              className={LABEL_CLASS_NAME}

            >

              {isOneTime ? "Date" : "Start date"}

            </label>

            <input

              id={`${formId}-start-date`}

              type="date"

              required

              value={values.effectiveStartDate}

              onChange={(event) =>

                onChange(

                  updateAvailabilityStartDate(

                    values,

                    event.target.value,

                    mode

                  )

                )

              }

              className={`${FIELD_CLASS_NAME} mt-1.5`}

            />

          </div>

          {!isOneTime && (

            <div>

              <label

                htmlFor={`${formId}-end-date`}

                className={LABEL_CLASS_NAME}

              >

                End date

              </label>

              <input

                id={`${formId}-end-date`}

                type="date"

                required

                min={
                  values.effectiveStartDate ||
                  undefined
                }

                value={values.effectiveEndDate}

                onChange={(event) =>

                  onChange(

                    updateAvailabilityEndDate(

                      values,

                      event.target.value,

                      mode

                    )

                  )

                }

                className={`${FIELD_CLASS_NAME} mt-1.5`}

              />

            </div>

          )}

        </div>

        {academicTerm && (

          <div className="
            flex items-start gap-2
            rounded-lg border border-border
            bg-background p-3
          ">

            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

            <div>

              <p className="text-xs font-medium text-foreground">

                Working academic term: {academicTerm.name}

              </p>

              <p className="mt-1 text-xs text-muted">

                Availability rules are independent of academic
                terms and may extend beyond these dates.

              </p>

            </div>

          </div>

        )}

      </section>


      {/* ============================================= */}
      {/* PRIORITY */}
      {/* ============================================= */}

      {!isUnavailable && (

        <section className={SECTION_CLASS_NAME}>

          <div>

            <h3 className="text-sm font-semibold text-foreground">

              Scheduling priority

            </h3>

            <p className="mt-1 text-xs text-muted">

              Higher priorities give this preference greater
              importance during future automated scheduling.

            </p>

          </div>

          <div>

            <label

              htmlFor={`${formId}-priority`}

              className={LABEL_CLASS_NAME}

            >

              Preference priority

            </label>

            <select

              id={`${formId}-priority`}

              value={values.priority}

              onChange={(event) => {

                const priority =
                  Number(event.target.value);

                if (

                  isAvailabilityPriority(
                    priority
                  )

                ) {

                  onChange({

                    ...values,

                    priority,

                  });

                }

              }}

              className={`${FIELD_CLASS_NAME} mt-1.5`}

            >

              {AVAILABILITY_PRIORITIES.map(

                (priority) => (

                  <option

                    key={priority.value}

                    value={priority.value}

                  >

                    {priority.value} — {priority.label}

                  </option>

                )

              )}

            </select>

          </div>

        </section>

      )}


      {/* ============================================= */}
      {/* LIVE SUMMARY */}
      {/* ============================================= */}

      <section className="
        space-y-4 rounded-xl border
        border-border bg-background p-4
      ">

        <div className="flex items-center gap-2">

          <CalendarRange className="h-4 w-4 text-primary" />

          <h3 className="text-sm font-semibold text-foreground">

            Availability summary

          </h3>

        </div>

        <div className="grid grid-cols-2 gap-3">

          <div className="
            rounded-lg border border-border
            bg-surface p-3
          ">

            <p className="text-xs text-muted">

              {mode === "create"

                ? "Records to create"

                : "Records to update"}

            </p>

            <p className="mt-1 text-xl font-semibold text-foreground">

              {summary.recordsToSave}

            </p>

          </div>

          <div className="
            rounded-lg border border-border
            bg-surface p-3
          ">

            <p className="text-xs text-muted">

              Total occurrences

            </p>

            <p className="mt-1 text-xl font-semibold text-foreground">

              {summary.occurrences}

            </p>

          </div>

          <div className="
            rounded-lg border border-border
            bg-surface p-3
          ">

            <p className="text-xs text-muted">

              Duration per occurrence

            </p>

            <p className="mt-1 text-lg font-semibold text-foreground">

              {summary.durationLabel}

            </p>

          </div>

          <div className="
            rounded-lg border border-border
            bg-surface p-3
          ">

            <p className="text-xs text-muted">

              Total configured time

            </p>

            <p className="mt-1 text-lg font-semibold text-foreground">

              {values.isAllDay

                ? `${summary.occurrences} ${
                    summary.occurrences === 1
                      ? "day"
                      : "days"
                  }`

                : formatClassDuration(
                    summary.totalMinutes
                  )}

            </p>

          </div>

        </div>


        {/* CONSTRAINT TYPE */}

        <div className={`
          flex items-start gap-2
          rounded-lg border p-3
          ${
            summary.isHardConstraint

              ? "border-danger/20 bg-danger/5"

              : "border-primary/20 bg-primary/5"
          }
        `}>

          {summary.isHardConstraint ? (

            <Ban className="mt-0.5 h-4 w-4 shrink-0 text-danger" />

          ) : (

            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

          )}

          <div>

            <p className="text-xs font-semibold text-foreground">

              {summary.isHardConstraint

                ? "Hard scheduling constraint"

                : "Soft scheduling constraint"}

            </p>

            <p className="mt-1 text-xs text-muted">

              {summary.isHardConstraint

                ? "When applicable, this rule prevents scheduling during the configured time."

                : "This rule influences scheduling preferences without automatically preventing scheduling."}

            </p>

          </div>

        </div>

        <p className="text-xs text-muted">

          Summary values represent the configured rule,
          not combined availability across overlapping rules
          or academic commitments.

        </p>

      </section>


      {/* ============================================= */}
      {/* VALIDATION FEEDBACK */}
      {/* ============================================= */}

      <div

        aria-live="polite"

        className={`
          flex items-start gap-2
          rounded-lg border p-3
          ${
            validation.success

              ? "border-success/20 bg-success/5"

              : "border-warning/20 bg-warning/5"
          }
        `}

      >

        {validation.success ? (

          <>

            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />

            <p className="text-xs font-medium text-success">

              Availability configuration is valid.

            </p>

          </>

        ) : (

          <>

            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

            <p className="text-xs font-medium text-foreground">

              {validation.error}

            </p>

          </>

        )}

      </div>

    </fieldset>

  );

}