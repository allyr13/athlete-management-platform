"use client";

import { useId } from "react";

import {
  ACADEMIC_TERM_TYPES,
  type AcademicTermType,
} from "@repo/supabase/types/academic-terms";

import type {
  AcademicTermFormValues,
} from "../../lib/academic-term-validation";

type AcademicTermFormProps = {
  values: AcademicTermFormValues;
  onChange: (
    values: AcademicTermFormValues
  ) => void;
  disabled?: boolean;
};

const inputClassName = `
  h-11 w-full rounded-lg
  border border-border bg-surface
  px-3 text-sm text-foreground
  outline-none transition-colors
  placeholder:text-muted
  focus:border-primary
  focus:ring-2 focus:ring-primary/15
  disabled:cursor-not-allowed
  disabled:opacity-60
`;

const labelClassName = `
  block text-sm font-medium
  text-foreground
`;

export function AcademicTermForm({
  values,
  onChange,
  disabled = false,
}: AcademicTermFormProps) {
  const id = useId();

  const hasInvalidDateRange =
    Boolean(values.startDate) &&
    Boolean(values.endDate) &&
    values.endDate < values.startDate;

  function updateField<
    K extends keyof AcademicTermFormValues
  >(
    field: K,
    value: AcademicTermFormValues[K]
  ) {
    onChange({
      ...values,
      [field]: value,
    });
  }

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-5"
    >
      {/* ACADEMIC TERM NAME */}

      <div className="space-y-2">
        <label
          htmlFor={`${id}-name`}
          className={labelClassName}
        >
          Academic term name
          <span className="ml-1 text-danger">
            *
          </span>
        </label>

        <input
          id={`${id}-name`}
          type="text"
          required
          maxLength={100}
          value={values.name}
          onChange={(event) =>
            updateField(
              "name",
              event.target.value
            )
          }
          placeholder="e.g. Spring 2027"
          className={inputClassName}
        />

        <p className="text-xs text-muted">
          Use a recognizable name for this
          academic period.
        </p>
      </div>

      {/* TERM TYPE */}

      <div className="space-y-2">
        <label
          htmlFor={`${id}-type`}
          className={labelClassName}
        >
          Term type
          <span className="ml-1 text-danger">
            *
          </span>
        </label>

        <select
          id={`${id}-type`}
          required
          value={values.termType}
          onChange={(event) =>
            updateField(
              "termType",
              event.target.value as AcademicTermType
            )
          }
          className={inputClassName}
        >
          {ACADEMIC_TERM_TYPES.map((type) => (
            <option
              key={type.value}
              value={type.value}
            >
              {type.label}
            </option>
          ))}
        </select>
      </div>

      {/* DATE RANGE */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        {/* START DATE */}

        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`${id}-start`}
            className={labelClassName}
          >
            Start date
            <span className="ml-1 text-danger">
              *
            </span>
          </label>

          <input
            id={`${id}-start`}
            type="date"
            required
            min="0001-01-01"
            max="9999-12-31"
            value={values.startDate}
            onChange={(event) =>
              updateField(
                "startDate",
                event.target.value
              )
            }
            className={inputClassName}
          />
        </div>

        {/* END DATE */}

        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`${id}-end`}
            className={labelClassName}
          >
            End date
            <span className="ml-1 text-danger">
              *
            </span>
          </label>

          <input
            id={`${id}-end`}
            type="date"
            required
            min={
              values.startDate ||
              "0001-01-01"
            }
            max="9999-12-31"
            value={values.endDate}
            aria-invalid={hasInvalidDateRange}
            aria-describedby={
              hasInvalidDateRange
                ? `${id}-date-error`
                : undefined
            }
            onChange={(event) =>
              updateField(
                "endDate",
                event.target.value
              )
            }
            className={inputClassName}
          />
        </div>
      </div>

      {/* DATE VALIDATION */}

      {hasInvalidDateRange && (
        <p
          id={`${id}-date-error`}
          role="alert"
          className="text-xs text-danger"
        >
          End date cannot precede the start date.
        </p>
      )}

      {/* DESCRIPTION */}

      <div className="space-y-2">
        <label
          htmlFor={`${id}-description`}
          className={labelClassName}
        >
          Description

          <span className="ml-2 text-xs font-normal text-muted">
            Optional
          </span>
        </label>

        <textarea
          id={`${id}-description`}
          rows={3}
          maxLength={1000}
          value={values.description}
          onChange={(event) =>
            updateField(
              "description",
              event.target.value
            )
          }
          placeholder="Additional information about this academic term..."
          className="
            w-full resize-y rounded-lg
            border border-border bg-surface
            px-3 py-3 text-sm text-foreground
            outline-none transition-colors
            placeholder:text-muted
            focus:border-primary
            focus:ring-2 focus:ring-primary/15
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        />

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Additional notes or scheduling information.
          </p>

          <p className="shrink-0 text-xs tabular-nums text-muted">
            {values.description.length}/1,000
          </p>
        </div>
      </div>
    </fieldset>
  );
}