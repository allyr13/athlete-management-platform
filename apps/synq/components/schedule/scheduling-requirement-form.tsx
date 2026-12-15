
"use client";

import {
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  Layers,
  Loader2,
  Search,
  Settings2,
  Users,
} from "lucide-react";

import {
  SCHEDULED_EVENT_TYPES,
  getScheduledEventAthletes,
  type ScheduledEventType,
} from "@repo/supabase/types/scheduled-events";

import {
  SCHEDULING_WEEKDAYS,
  SCHEDULING_PRIORITIES,
  type SchedulingWeekday,
  type SchedulingPriority,
} from "@repo/supabase/types/scheduling-requirements";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  createSchedulingRequirementSchema,
  getSchedulingRequirementFormErrors,
  type SchedulingRequirementFormValues,
  type SchedulingRequirementFormErrors,
} from "@/lib/scheduling-requirement-validation";


// =========================================================
// PROPS
// =========================================================

type SchedulingRequirementFormProps = {
  mode: "create" | "edit";

  values: SchedulingRequirementFormValues;

  groups: readonly ResolvedPracticeGroup[];

  onChange: (
    values: SchedulingRequirementFormValues
  ) => void;

  onSubmit: (
    values: SchedulingRequirementFormValues
  ) => void | Promise<void>;

  onCancel: () => void;

  isSubmitting?: boolean;

  submitError?: string | null;

  hasChanges?: boolean;
};


// =========================================================
// STYLES
// =========================================================

const inputClassName =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2.5 text-sm " +
  "text-foreground outline-none transition " +
  "placeholder:text-muted " +
  "focus:border-primary focus:ring-2 " +
  "focus:ring-primary/15 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName =
  "block text-sm font-medium text-foreground";

const sectionClassName =
  "space-y-4 border-t border-border pt-6";


// =========================================================
// FIELD COMPONENT
// =========================================================

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className={labelClassName}>
        {label}

        <div className="mt-1.5">
          {children}
        </div>
      </label>

      {hint && (
        <p className="text-xs text-muted">
          {hint}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}


// =========================================================
// FORM COMPONENT
// =========================================================

export function SchedulingRequirementForm({
  mode,
  values,
  groups,
  onChange,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitError = null,
  hasChanges = true,
}: SchedulingRequirementFormProps) {
  const formId = useId();

  const [fieldErrors, setFieldErrors] =
    useState<SchedulingRequirementFormErrors>({});

  const [hasAttemptedSubmit, setHasAttemptedSubmit] =
    useState(false);

  const [groupSearch, setGroupSearch] =
    useState("");

  const [advancedOpen, setAdvancedOpen] =
    useState(false);


  // =======================================================
  // PRACTICE GROUPS
  // =======================================================

  const activeGroups = groups
    .filter((group) => group.isActive)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name)
    );

  const activeGroupIds = new Set(
    activeGroups.map((group) => group.id)
  );

  const selectedGroups = groups.filter(
    (group) =>
      values.practiceGroupIds.includes(group.id)
  );

  const invalidGroupIds =
    values.practiceGroupIds.filter(
      (id) => !activeGroupIds.has(id)
    );

  const hasInvalidGroups =
    invalidGroupIds.length > 0;

  const filteredGroups = activeGroups.filter(
    (group) => {
      const search =
        groupSearch.trim().toLowerCase();

      return (
        group.name.toLowerCase().includes(search) ||
        (group.description ?? "")
          .toLowerCase()
          .includes(search)
      );
    }
  );

  const selectedAthletes =
    getScheduledEventAthletes(selectedGroups);

  const hasEmptyGroups = selectedGroups.some(
    (group) => group.athleteCount === 0
  );


  // =======================================================
  // WEEKLY DEMAND
  // =======================================================

  const weeklyMinutes =
    values.durationMinutes *
    values.sessionsPerWeek;

  const weeklyHours =
    weeklyMinutes / 60;


  // =======================================================
  // VALIDATION
  // =======================================================

  function validateValues(
    nextValues: SchedulingRequirementFormValues
  ) {
    const result =
      createSchedulingRequirementSchema.safeParse(
        nextValues
      );

    setFieldErrors(
      result.success
        ? {}
        : getSchedulingRequirementFormErrors(
            result.error
          )
    );

    return result;
  }


  // =======================================================
  // FORM UPDATES
  // =======================================================

  function updateValues(
    updates: Partial<SchedulingRequirementFormValues>
  ) {
    const nextValues = {
      ...values,
      ...updates,
    };

    onChange(nextValues);

    if (hasAttemptedSubmit) {
      validateValues(nextValues);
    }
  }

  function togglePracticeGroup(
    practiceGroupId: string
  ) {
    const isSelected =
      values.practiceGroupIds.includes(
        practiceGroupId
      );

    updateValues({
      practiceGroupIds: isSelected
        ? values.practiceGroupIds.filter(
            (id) => id !== practiceGroupId
          )
        : [
            ...values.practiceGroupIds,
            practiceGroupId,
          ],
    });
  }

  function toggleAllowedDay(
    day: SchedulingWeekday
  ) {
    const isSelected =
      values.allowedDays.includes(day);

    const allowedDays = isSelected
      ? values.allowedDays.filter(
          (value) => value !== day
        )
      : [...values.allowedDays, day];

    updateValues({
      allowedDays: allowedDays.sort(
        (a, b) => a - b
      ),

      preferredDays:
        values.preferredDays.filter(
          (value) =>
            allowedDays.includes(value)
        ),
    });
  }

  function togglePreferredDay(
    day: SchedulingWeekday
  ) {
    if (!values.allowedDays.includes(day)) {
      return;
    }

    const isSelected =
      values.preferredDays.includes(day);

    updateValues({
      preferredDays: isSelected
        ? values.preferredDays.filter(
            (value) => value !== day
          )
        : [...values.preferredDays, day].sort(
            (a, b) => a - b
          ),
    });
  }

  function removeInvalidGroups() {
    updateValues({
      practiceGroupIds:
        values.practiceGroupIds.filter(
          (id) => activeGroupIds.has(id)
        ),
    });
  }


  // =======================================================
  // SUBMISSION
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      isSubmitting ||
      (mode === "edit" && !hasChanges)
    ) {
      return;
    }

    setHasAttemptedSubmit(true);

    const result = validateValues(values);

    if (!result.success) {
      const advancedFields = [
        "priority",
        "preferredDays",
        "maxSessionsPerDay",
        "minDaysBetweenSessions",
        "sortOrder",
        "description",
        "notes",
        "isActive",
      ];

      if (
        result.error.issues.some(
          (issue) =>
            advancedFields.includes(
              String(issue.path[0])
            )
        )
      ) {
        setAdvancedOpen(true);
      }

      return;
    }

    if (hasInvalidGroups) {
      return;
    }

    await onSubmit(result.data);
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
    >
      <fieldset
        disabled={isSubmitting}
        className="min-w-0 space-y-6"
      >

        {/* SESSION INFORMATION */}

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />

            <h3 className="font-semibold text-foreground">
              Session information
            </h3>
          </div>

          <Field
            label="Requirement name *"
            error={fieldErrors.name}
          >
            <input
              type="text"
              required
              maxLength={100}
              value={values.name}
              onChange={(event) =>
                updateValues({
                  name: event.target.value,
                })
              }
              placeholder="e.g. Full Team Practice"
              className={inputClassName}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Event type *"
              error={fieldErrors.eventType}
            >
              <select
                value={values.eventType}
                onChange={(event) =>
                  updateValues({
                    eventType:
                      event.target.value as ScheduledEventType,
                  })
                }
                className={inputClassName}
              >
                {SCHEDULED_EVENT_TYPES.map(
                  (type) => (
                    <option
                      key={type.value}
                      value={type.value}
                    >
                      {type.label}
                    </option>
                  )
                )}
              </select>
            </Field>

            <Field
              label="Location"
              error={fieldErrors.location}
            >
              <input
                type="text"
                maxLength={200}
                value={values.location}
                onChange={(event) =>
                  updateValues({
                    location: event.target.value,
                  })
                }
                placeholder="e.g. Softball Field"
                className={inputClassName}
              />
            </Field>
          </div>
        </section>


        {/* WEEKLY SCHEDULE */}

        <section className={sectionClassName}>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />

            <h3 className="font-semibold text-foreground">
              Weekly schedule
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Session duration *"
              error={fieldErrors.durationMinutes}
            >
              <select
                value={values.durationMinutes}
                onChange={(event) =>
                  updateValues({
                    durationMinutes:
                      Number(event.target.value),
                  })
                }
                className={inputClassName}
              >
                {Array.from(
                  { length: 48 },
                  (_, index) => (index + 1) * 15
                ).map((minutes) => (
                  <option
                    key={minutes}
                    value={minutes}
                  >
                    {minutes < 60
                      ? `${minutes} minutes`
                      : `${Math.floor(minutes / 60)} hr${
                          minutes % 60
                            ? ` ${minutes % 60} min`
                            : ""
                        }`}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Sessions per week *"
              error={fieldErrors.sessionsPerWeek}
            >
              <select
                value={values.sessionsPerWeek}
                onChange={(event) =>
                  updateValues({
                    sessionsPerWeek:
                      Number(event.target.value),
                  })
                }
                className={inputClassName}
              >
                {Array.from(
                  { length: 21 },
                  (_, index) => index + 1
                ).map((count) => (
                  <option
                    key={count}
                    value={count}
                  >
                    {count}{" "}
                    {count === 1
                      ? "session"
                      : "sessions"}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-muted">
              Total weekly duration
            </p>

            <p className="mt-1 text-lg font-semibold text-foreground">
              {Number(weeklyHours.toFixed(2))} hours
            </p>
          </div>


          {/* ALLOWED DAYS */}

          <div className="space-y-2">
            <p className={labelClassName}>
              Allowed days *
            </p>

            <p className="text-xs text-muted">
              Select the days on which this session
              may be scheduled.
            </p>

            <div className="grid grid-cols-7 gap-1.5">
              {SCHEDULING_WEEKDAYS.map((day) => {
                const selected =
                  values.allowedDays.includes(
                    day.value
                  );

                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-label={day.label}
                    aria-pressed={selected}
                    onClick={() =>
                      toggleAllowedDay(day.value)
                    }
                    className={[
                      "rounded-lg border px-1 py-2.5",
                      "text-xs font-medium transition",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-muted hover:border-primary",
                    ].join(" ")}
                  >
                    {day.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  updateValues({
                    allowedDays: [1, 2, 3, 4, 5],

                    preferredDays:
                      values.preferredDays.filter(
                        (day) => day <= 5
                      ),
                  })
                }
                className="text-xs font-medium text-primary hover:underline"
              >
                Weekdays
              </button>

              <button
                type="button"
                onClick={() =>
                  updateValues({
                    allowedDays: [
                      1, 2, 3, 4, 5, 6, 7,
                    ],
                  })
                }
                className="text-xs font-medium text-primary hover:underline"
              >
                All days
              </button>

              <button
                type="button"
                onClick={() =>
                  updateValues({
                    allowedDays: [],
                    preferredDays: [],
                  })
                }
                className="text-xs font-medium text-muted hover:underline"
              >
                Clear
              </button>
            </div>

            {fieldErrors.allowedDays && (
              <p
                role="alert"
                className="text-xs text-danger"
              >
                {fieldErrors.allowedDays}
              </p>
            )}
          </div>


          {/* TIME WINDOW */}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Earliest start *"
              error={fieldErrors.earliestStartTime}
            >
              <input
                type="time"
                step={60}
                value={values.earliestStartTime}
                onChange={(event) =>
                  updateValues({
                    earliestStartTime:
                      event.target.value,
                  })
                }
                className={inputClassName}
              />
            </Field>

            <Field
              label="Latest end *"
              error={fieldErrors.latestEndTime}
            >
              <input
                type="time"
                step={60}
                value={
                  values.latestEndTime.startsWith("24:")
                    ? ""
                    : values.latestEndTime
                }
                onChange={(event) =>
                  updateValues({
                    latestEndTime:
                      event.target.value,
                  })
                }
                className={inputClassName}
              />

              <button
                type="button"
                aria-pressed={
                  values.latestEndTime.startsWith("24:")
                }
                onClick={() =>
                  updateValues({
                    latestEndTime: "24:00",
                  })
                }
                className="mt-2 text-xs font-medium text-primary hover:underline"
              >
                {values.latestEndTime.startsWith("24:")
                  ? "Midnight selected"
                  : "Allow until midnight"}
              </button>
            </Field>
          </div>

          <p className="text-xs text-muted">
            SynQ will search for available session times
            within this window using your organization's
            local timezone.
          </p>
        </section>


        {/* PRACTICE GROUPS */}

        <section className={sectionClassName}>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />

            <h3 className="font-semibold text-foreground">
              Practice groups *
            </h3>
          </div>

          <p className="text-sm text-muted">
            Select the groups that must participate
            in each session.
          </p>

          {hasInvalidGroups && (
            <div className="space-y-2 rounded-lg border border-warning/30 bg-warning/10 p-3">
              <p className="text-sm text-warning">
                This requirement contains inactive
                or unavailable practice groups.
              </p>

              <button
                type="button"
                onClick={removeInvalidGroups}
                className="text-xs font-medium text-primary hover:underline"
              >
                Remove unavailable groups
              </button>
            </div>
          )}

          {activeGroups.length > 0 ? (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />

                <input
                  type="search"
                  aria-label="Search practice groups"
                  value={groupSearch}
                  onChange={(event) =>
                    setGroupSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search practice groups..."
                  className={`${inputClassName} pl-9`}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">
                  {values.practiceGroupIds.length} selected
                </span>

                <button
                  type="button"
                  onClick={() =>
                    updateValues({
                      practiceGroupIds: [],
                    })
                  }
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Clear selection
                </button>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {filteredGroups.map((group) => {
                  const selected =
                    values.practiceGroupIds.includes(
                      group.id
                    );

                  return (
                    <button
                      key={group.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        togglePracticeGroup(group.id)
                      }
                      className={[
                        "flex w-full items-center gap-3",
                        "rounded-lg border p-3 text-left transition",
                        selected
                          ? "border-primary bg-primary/5"
                          : "border-border bg-surface hover:border-primary/40",
                      ].join(" ")}
                    >
                      <div
                        className="h-9 w-1 shrink-0 rounded-full"
                        style={{
                          backgroundColor: group.color,
                        }}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {group.name}
                        </p>

                        <p className="mt-0.5 text-xs text-muted">
                          {group.athleteCount}{" "}
                          {group.athleteCount === 1
                            ? "athlete"
                            : "athletes"}

                          {group.athleteCount === 0 &&
                            " · Empty group"}
                        </p>
                      </div>

                      <div
                        className={[
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface",
                        ].join(" ")}
                      >
                        {selected && (
                          <Check className="h-3.5 w-3.5" />
                        )}
                      </div>
                    </button>
                  );
                })}

                {filteredGroups.length === 0 && (
                  <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted">
                    No matching practice groups.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-5 text-center">
              <Layers className="mx-auto mb-2 h-6 w-6 text-muted" />

              <p className="text-sm font-medium text-foreground">
                No active practice groups
              </p>

              <p className="mt-1 text-xs text-muted">
                Create a practice group before
                adding a scheduling requirement.
              </p>
            </div>
          )}

          {fieldErrors.practiceGroupIds && (
            <p
              role="alert"
              className="text-xs text-danger"
            >
              {fieldErrors.practiceGroupIds}
            </p>
          )}


          {/* PARTICIPANT PREVIEW */}

          {selectedGroups.length > 0 && (
            <div className="space-y-3 rounded-xl border border-border bg-background p-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />

                <h4 className="text-sm font-semibold text-foreground">
                  Participant summary
                </h4>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="text-xs text-muted">
                    Selected groups
                  </p>

                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {selectedGroups.length}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="text-xs text-muted">
                    Unique athletes
                  </p>

                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {selectedAthletes.length}
                  </p>
                </div>
              </div>

              {hasEmptyGroups && (
                <div className="flex items-start gap-2 text-xs text-warning">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                  <p>
                    One or more selected groups are
                    empty. This requirement will not
                    be eligible for automatic scheduling
                    until those groups contain athletes.
                  </p>
                </div>
              )}

              {selectedAthletes.length > 0 && (
                <details className="rounded-lg border border-border bg-surface">
                  <summary className="cursor-pointer px-3 py-2.5 text-xs font-medium text-foreground">
                    View participating athletes
                  </summary>

                  <div className="max-h-40 space-y-2 overflow-y-auto border-t border-border p-3">
                    {selectedAthletes.map(
                      (athlete) => (
                        <div
                          key={athlete.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-foreground">
                            {athlete.displayName}
                          </span>

                          {athlete.jerseyNumber !== null && (
                            <span className="text-muted">
                              #{athlete.jerseyNumber}
                            </span>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </details>
              )}
            </div>
          )}
        </section>


        {/* ADVANCED SETTINGS */}

        <section className={sectionClassName}>
          <details
            open={advancedOpen}
            onToggle={(event) =>
              setAdvancedOpen(
                event.currentTarget.open
              )
            }
            className="rounded-xl border border-border bg-surface"
          >
            <summary className="cursor-pointer px-4 py-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <Settings2 className="h-4 w-4 text-primary" />

                Advanced settings
              </span>
            </summary>

            <div className="space-y-5 border-t border-border p-4">
              <Field
                label="Scheduling priority"
                error={fieldErrors.priority}
                hint="Higher-priority requirements will be considered first."
              >
                <select
                  value={values.priority}
                  onChange={(event) =>
                    updateValues({
                      priority: Number(
                        event.target.value
                      ) as SchedulingPriority,
                    })
                  }
                  className={inputClassName}
                >
                  {SCHEDULING_PRIORITIES.map(
                    (priority) => (
                      <option
                        key={priority.value}
                        value={priority.value}
                      >
                        {priority.label}
                      </option>
                    )
                  )}
                </select>
              </Field>


              {/* PREFERRED DAYS */}

              <div className="space-y-2">
                <p className={labelClassName}>
                  Preferred days
                </p>

                <p className="text-xs text-muted">
                  Optional. SynQ will favor these
                  days when possible.
                </p>

                <div className="grid grid-cols-7 gap-1.5">
                  {SCHEDULING_WEEKDAYS.map((day) => {
                    const allowed =
                      values.allowedDays.includes(
                        day.value
                      );

                    const selected =
                      values.preferredDays.includes(
                        day.value
                      );

                    return (
                      <button
                        key={day.value}
                        type="button"
                        disabled={!allowed}
                        aria-label={`Prefer ${day.label}`}
                        aria-pressed={selected}
                        onClick={() =>
                          togglePreferredDay(day.value)
                        }
                        className={[
                          "rounded-lg border px-1 py-2.5 text-xs font-medium transition",
                          selected
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-surface text-muted",
                          "disabled:cursor-not-allowed disabled:opacity-30",
                        ].join(" ")}
                      >
                        {day.shortLabel}
                      </button>
                    );
                  })}
                </div>

                {fieldErrors.preferredDays && (
                  <p className="text-xs text-danger">
                    {fieldErrors.preferredDays}
                  </p>
                )}
              </div>


              {/* SESSION CONSTRAINTS */}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Maximum sessions per day"
                  error={fieldErrors.maxSessionsPerDay}
                >
                  <select
                    value={values.maxSessionsPerDay}
                    onChange={(event) =>
                      updateValues({
                        maxSessionsPerDay:
                          Number(event.target.value),
                      })
                    }
                    className={inputClassName}
                  >
                    <option value={1}>1 session</option>
                    <option value={2}>2 sessions</option>
                    <option value={3}>3 sessions</option>
                  </select>
                </Field>

                <Field
                  label="Minimum session spacing"
                  error={fieldErrors.minDaysBetweenSessions}
                >
                  <select
                    value={values.minDaysBetweenSessions}
                    onChange={(event) =>
                      updateValues({
                        minDaysBetweenSessions:
                          Number(event.target.value),
                      })
                    }
                    className={inputClassName}
                  >
                    <option value={0}>
                      Same day allowed
                    </option>

                    <option value={1}>
                      Different days
                    </option>

                    <option value={2}>
                      1 day between sessions
                    </option>

                    <option value={3}>
                      2 days between sessions
                    </option>

                    <option value={4}>
                      3 days between sessions
                    </option>

                    <option value={5}>
                      4 days between sessions
                    </option>

                    <option value={6}>
                      5 days between sessions
                    </option>
                  </select>
                </Field>
              </div>

              <Field
                label="Display order"
                error={fieldErrors.sortOrder}
                hint="Lower numbers appear first in the requirements list."
              >
                <input
                  type="number"
                  min={0}
                  max={2147483647}
                  step={1}
                  value={values.sortOrder}
                  onChange={(event) =>
                    updateValues({
                      sortOrder:
                        Number(event.target.value),
                    })
                  }
                  className={inputClassName}
                />
              </Field>

              <Field
                label="Description"
                error={fieldErrors.description}
              >
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={values.description}
                  onChange={(event) =>
                    updateValues({
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe this scheduling requirement..."
                  className={`${inputClassName} resize-y`}
                />
              </Field>

              <Field
                label="Session notes"
                error={fieldErrors.notes}
                hint="These notes can be carried into generated calendar events."
              >
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={values.notes}
                  onChange={(event) =>
                    updateValues({
                      notes: event.target.value,
                    })
                  }
                  placeholder="Additional session information..."
                  className={`${inputClassName} resize-y`}
                />
              </Field>

              <label className="flex items-start gap-3 rounded-lg border border-border p-3">
                <input
                  type="checkbox"
                  checked={values.isActive}
                  onChange={(event) =>
                    updateValues({
                      isActive: event.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 accent-primary"
                />

                <div>
                  <p className="text-sm font-medium text-foreground">
                    Active requirement
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    Include this requirement in
                    automatic schedule generation.
                  </p>
                </div>
              </label>
            </div>
          </details>
        </section>
      </fieldset>


      {/* VALIDATION SUMMARY */}

      {hasAttemptedSubmit &&
        Object.keys(fieldErrors).length > 0 && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />

            <p className="text-sm text-danger">
              {Object.values(fieldErrors)[0] ??
                "Please review the highlighted fields."}
            </p>
          </div>
        )}


      {/* SUBMISSION ERROR */}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />

          <p className="text-sm text-danger">
            {submitError}
          </p>
        </div>
      )}


      {/* FORM ACTIONS */}

      <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-background disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={
            isSubmitting ||
            activeGroups.length === 0 ||
            hasInvalidGroups ||
            (mode === "edit" && !hasChanges)
          }
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}

          {isSubmitting
            ? "Saving..."
            : mode === "create"
              ? "Create requirement"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}
