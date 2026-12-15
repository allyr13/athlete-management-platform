"use client";

import {
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  Layers,
  Loader2,
  MapPin,
  Search,
  Users,
} from "lucide-react";

import {
  SCHEDULED_EVENT_TYPES,
  scheduledEventTimeToSeconds,
  formatScheduledEventDuration,
  getScheduledEventAthletes,
  type ScheduledEventType,
} from "@repo/supabase/types/scheduled-events";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  validateCreateScheduledEventForm,
  SCHEDULED_EVENT_TITLE_MAX_LENGTH,
  SCHEDULED_EVENT_LOCATION_MAX_LENGTH,
  SCHEDULED_EVENT_NOTES_MAX_LENGTH,
  type ScheduledEventFormValues,
  type ScheduledEventFormMode,
  type ScheduledEventFieldErrors,
} from "../../lib/scheduled-event-validation";


// =========================================================
// PROPS
// =========================================================

type ScheduledEventFormProps = {
  mode: ScheduledEventFormMode;

  values: ScheduledEventFormValues;

  groups: readonly ResolvedPracticeGroup[];

  onChange: (
    values: ScheduledEventFormValues
  ) => void;

  onSubmit: (
    values: ScheduledEventFormValues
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


// =========================================================
// FIELD ERROR
// =========================================================

function FieldError({
  message,
}: {
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p
      role="alert"
      className="mt-1.5 text-xs text-danger"
    >
      {message}
    </p>
  );
}


// =========================================================
// FORM COMPONENT
// =========================================================

export function ScheduledEventForm({
  mode,
  values,
  groups,
  onChange,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitError = null,
  hasChanges = true,
}: ScheduledEventFormProps) {
  const [fieldErrors, setFieldErrors] =
    useState<ScheduledEventFieldErrors>({});

  const [groupSearch, setGroupSearch] =
    useState("");

  const [hasAttemptedSubmit, setHasAttemptedSubmit] =
    useState(false);


  // =======================================================
  // PRACTICE GROUPS
  // =======================================================

  const activeGroups = useMemo(
    () =>
      groups
        .filter((group) => group.isActive)
        .sort(
          (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.name.localeCompare(b.name)
        ),
    [groups]
  );

  const selectedGroups = useMemo(
    () =>
      groups.filter((group) =>
        values.practiceGroupIds.includes(
          group.id
        )
      ),
    [groups, values.practiceGroupIds]
  );

  const inactiveSelectedGroups = useMemo(
    () =>
      selectedGroups.filter(
        (group) => !group.isActive
      ),
    [selectedGroups]
  );

  const unresolvedSelectedGroupIds = useMemo(
    () => {
      const knownGroupIds = new Set(
        groups.map((group) => group.id)
      );

      return values.practiceGroupIds.filter(
        (groupId) =>
          !knownGroupIds.has(groupId)
      );
    },
    [groups, values.practiceGroupIds]
  );

  const hasInvalidGroups =
    inactiveSelectedGroups.length > 0 ||
    unresolvedSelectedGroupIds.length > 0;

  const filteredGroups = useMemo(
    () => {
      const search =
        groupSearch.trim().toLowerCase();

      if (!search) {
        return activeGroups;
      }

      return activeGroups.filter(
        (group) =>
          group.name
            .toLowerCase()
            .includes(search) ||
          (group.description ?? "")
            .toLowerCase()
            .includes(search)
      );
    },
    [activeGroups, groupSearch]
  );


  // =======================================================
  // PARTICIPANT PREVIEW
  // =======================================================

  const selectedAthletes = useMemo(
    () =>
      getScheduledEventAthletes(
        selectedGroups
      ),
    [selectedGroups]
  );

  const athleteCount =
    selectedAthletes.length;

  const totalGroupMemberships =
    selectedGroups.reduce(
      (total, group) =>
        total + group.athleteCount,
      0
    );

  const duplicateMemberships =
    Math.max(
      0,
      totalGroupMemberships - athleteCount
    );


  // =======================================================
  // DURATION
  // =======================================================

  const durationMinutes = useMemo(
    () => {
      try {
        const start =
          scheduledEventTimeToSeconds(
            values.startTime
          );

        const end =
          scheduledEventTimeToSeconds(
            values.endTime
          );

        if (end <= start) {
          return null;
        }

        return (end - start) / 60;
      } catch {
        return null;
      }
    },
    [values.startTime, values.endTime]
  );


  // =======================================================
  // FORM UPDATES
  // =======================================================

  function updateValues(
    updates: Partial<ScheduledEventFormValues>
  ) {
    const nextValues = {
      ...values,
      ...updates,
    };

    onChange(nextValues);

    if (hasAttemptedSubmit) {
      const result =
        validateCreateScheduledEventForm(
          nextValues
        );

      setFieldErrors(
        result.fieldErrors
      );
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
            (id) =>
              id !== practiceGroupId
          )
        : [
            ...values.practiceGroupIds,
            practiceGroupId,
          ],
    });
  }

  function removeInvalidGroups() {
    const activeGroupIds = new Set(
      activeGroups.map(
        (group) => group.id
      )
    );

    updateValues({
      practiceGroupIds:
        values.practiceGroupIds.filter(
          (id) => activeGroupIds.has(id)
        ),
    });
  }

  function clearPracticeGroups() {
    updateValues({
      practiceGroupIds: [],
    });
  }


  // =======================================================
  // SUBMISSION
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setHasAttemptedSubmit(true);

    const validation =
      validateCreateScheduledEventForm(
        values
      );

    setFieldErrors(
      validation.fieldErrors
    );

    if (
      !validation.success ||
      hasInvalidGroups
    ) {
      return;
    }

    if (
      mode === "edit" &&
      !hasChanges
    ) {
      return;
    }

    await onSubmit(values);
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
    >
      <fieldset
        disabled={isSubmitting}
        className="min-w-0 space-y-6"
      >
        {/* ===============================================
            EVENT INFORMATION
        =============================================== */}

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays
              className="h-5 w-5 text-primary"
            />

            <h3 className="font-semibold text-foreground">
              Event information
            </h3>
          </div>

          <div>
            <label
              htmlFor="scheduled-event-title"
              className={labelClassName}
            >
              Event title *
            </label>

            <input
              id="scheduled-event-title"
              type="text"
              required
              maxLength={
                SCHEDULED_EVENT_TITLE_MAX_LENGTH
              }
              value={values.title}
              onChange={(event) =>
                updateValues({
                  title: event.target.value,
                })
              }
              placeholder="e.g. Full Team Practice"
              aria-invalid={
                Boolean(fieldErrors.title)
              }
              className={`${inputClassName} mt-1.5`}
            />

            <FieldError
              message={fieldErrors.title}
            />
          </div>

          <div>
            <label
              htmlFor="scheduled-event-type"
              className={labelClassName}
            >
              Event type *
            </label>

            <select
              id="scheduled-event-type"
              value={values.eventType}
              onChange={(event) =>
                updateValues({
                  eventType:
                    event.target
                      .value as ScheduledEventType,
                })
              }
              className={`${inputClassName} mt-1.5`}
            >
              {SCHEDULED_EVENT_TYPES.map(
                (eventType) => (
                  <option
                    key={eventType.value}
                    value={eventType.value}
                  >
                    {eventType.label}
                  </option>
                )
              )}
            </select>

            <FieldError
              message={fieldErrors.eventType}
            />
          </div>
        </section>


        {/* ===============================================
            DATE AND TIME
        =============================================== */}

        <section className="space-y-4 border-t border-border pt-6">
          <div className="flex items-center gap-2">
            <Clock
              className="h-5 w-5 text-primary"
            />

            <h3 className="font-semibold text-foreground">
              Date and time
            </h3>
          </div>

          <div>
            <label
              htmlFor="scheduled-event-date"
              className={labelClassName}
            >
              Event date *
            </label>

            <input
              id="scheduled-event-date"
              type="date"
              required
              value={values.eventDate}
              onChange={(event) =>
                updateValues({
                  eventDate: event.target.value,
                })
              }
              aria-invalid={
                Boolean(fieldErrors.eventDate)
              }
              className={`${inputClassName} mt-1.5`}
            />

            <FieldError
              message={fieldErrors.eventDate}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="scheduled-event-start-time"
                className={labelClassName}
              >
                Start time *
              </label>

              <input
                id="scheduled-event-start-time"
                type="time"
                required
                value={values.startTime}
                onChange={(event) =>
                  updateValues({
                    startTime: event.target.value,
                  })
                }
                aria-invalid={
                  Boolean(fieldErrors.startTime)
                }
                className={`${inputClassName} mt-1.5`}
              />

              <FieldError
                message={fieldErrors.startTime}
              />
            </div>

            <div>
              <label
                htmlFor="scheduled-event-end-time"
                className={labelClassName}
              >
                End time *
              </label>

              <input
                id="scheduled-event-end-time"
                type="time"
                required
                value={values.endTime}
                onChange={(event) =>
                  updateValues({
                    endTime: event.target.value,
                  })
                }
                aria-invalid={
                  Boolean(fieldErrors.endTime)
                }
                className={`${inputClassName} mt-1.5`}
              />

              <FieldError
                message={fieldErrors.endTime}
              />
            </div>
          </div>

          {durationMinutes !== null ? (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
              <Clock
                className="h-4 w-4 text-muted"
              />

              <span className="text-sm text-muted">
                Duration:
              </span>

              <span className="text-sm font-semibold text-foreground">
                {formatScheduledEventDuration(
                  durationMinutes
                )}
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-sm text-danger">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
              />

              <p>
                End time must be after start time.
              </p>
            </div>
          )}

          <p className="text-xs text-muted">
            All times use your organization's
            local timezone.
          </p>
        </section>


        {/* ===============================================
            PRACTICE GROUP SELECTION
        =============================================== */}

        <section className="space-y-4 border-t border-border pt-6">
          <div>
            <div className="flex items-center gap-2">
              <Layers
                className="h-5 w-5 text-primary"
              />

              <h3 className="font-semibold text-foreground">
                Practice groups *
              </h3>
            </div>

            <p className="mt-1 text-sm text-muted">
              Select the groups participating
              in this event.
            </p>
          </div>

          {hasInvalidGroups && (
            <div className="space-y-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                />

                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">
                    Unavailable practice groups
                  </p>

                  <p className="text-xs text-muted">
                    Remove inactive or unavailable
                    groups before saving this event.
                  </p>

                  {inactiveSelectedGroups.map(
                    (group) => (
                      <p
                        key={group.id}
                        className="text-xs text-muted"
                      >
                        {group.name} — Inactive
                      </p>
                    )
                  )}

                  {unresolvedSelectedGroupIds.length >
                    0 && (
                    <p className="text-xs text-muted">
                      {
                        unresolvedSelectedGroupIds.length
                      }{" "}
                      unavailable group(s)
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={removeInvalidGroups}
                className="rounded-md border border-warning/30 px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-warning/10"
              >
                Remove unavailable groups
              </button>
            </div>
          )}

          {activeGroups.length > 0 ? (
            <>
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                />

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

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-muted">
                  {values.practiceGroupIds.length}{" "}
                  selected
                </span>

                {values.practiceGroupIds.length >
                  0 && (
                  <button
                    type="button"
                    onClick={clearPracticeGroups}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Clear selection
                  </button>
                )}
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {filteredGroups.map(
                  (group) => {
                    const isSelected =
                      values.practiceGroupIds.includes(
                        group.id
                      );

                    return (
                      <button
                        key={group.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          togglePracticeGroup(
                            group.id
                          )
                        }
                        className={[
                          "flex w-full items-center gap-3",
                          "rounded-lg border p-3 text-left",
                          "transition",
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-surface hover:border-primary/40",
                        ].join(" ")}
                      >
                        <div
                          className="h-9 w-1 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              group.color,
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
                            "flex h-5 w-5 shrink-0",
                            "items-center justify-center",
                            "rounded border transition",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-surface",
                          ].join(" ")}
                        >
                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5"
                            />
                          )}
                        </div>
                      </button>
                    );
                  }
                )}

                {filteredGroups.length === 0 && (
                  <div className="rounded-lg border border-dashed border-border p-5 text-center">
                    <p className="text-sm text-muted">
                      No matching practice groups.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-5 text-center">
              <Layers
                className="mx-auto mb-2 h-6 w-6 text-muted"
              />

              <p className="text-sm font-medium text-foreground">
                No active practice groups
              </p>

              <p className="mt-1 text-xs text-muted">
                Create or activate a practice
                group before scheduling an event.
              </p>
            </div>
          )}

          <FieldError
            message={
              fieldErrors.practiceGroupIds
            }
          />


          {/* =============================================
              PARTICIPANT SUMMARY
          ============================================= */}

          {selectedGroups.length > 0 && (
            <div className="space-y-3 rounded-xl border border-border bg-background p-4">
              <div className="flex items-center gap-2">
                <Users
                  className="h-4 w-4 text-primary"
                />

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
                    {athleteCount}
                  </p>
                </div>
              </div>

              {duplicateMemberships > 0 && (
                <p className="text-xs text-muted">
                  {duplicateMemberships} overlapping
                  group membership(s) were
                  deduplicated.
                </p>
              )}

              {athleteCount > 0 ? (
                <details className="rounded-lg border border-border bg-surface">
                  <summary className="cursor-pointer px-3 py-2.5 text-xs font-medium text-foreground">
                    View participating athletes
                  </summary>

                  <div className="max-h-40 space-y-2 overflow-y-auto border-t border-border p-3">
                    {selectedAthletes.map(
                      (athlete) => (
                        <div
                          key={athlete.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate text-xs text-foreground">
                            {athlete.displayName}
                          </span>

                          {athlete.jerseyNumber !==
                            null && (
                            <span className="shrink-0 text-xs text-muted">
                              #{athlete.jerseyNumber}
                            </span>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </details>
              ) : (
                <div className="flex items-start gap-2 text-xs text-warning">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />

                  <p>
                    The selected groups currently
                    contain no athletes.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>


        {/* ===============================================
            ADDITIONAL INFORMATION
        =============================================== */}

        <section className="space-y-4 border-t border-border pt-6">
          <div className="flex items-center gap-2">
            <MapPin
              className="h-5 w-5 text-primary"
            />

            <h3 className="font-semibold text-foreground">
              Additional information
            </h3>
          </div>

          <div>
            <label
              htmlFor="scheduled-event-location"
              className={labelClassName}
            >
              Location
            </label>

            <input
              id="scheduled-event-location"
              type="text"
              maxLength={
                SCHEDULED_EVENT_LOCATION_MAX_LENGTH
              }
              value={values.location}
              onChange={(event) =>
                updateValues({
                  location: event.target.value,
                })
              }
              placeholder="e.g. Softball Field"
              className={`${inputClassName} mt-1.5`}
            />

            <FieldError
              message={fieldErrors.location}
            />
          </div>

          <div>
            <label
              htmlFor="scheduled-event-notes"
              className={labelClassName}
            >
              Notes
            </label>

            <textarea
              id="scheduled-event-notes"
              rows={4}
              maxLength={
                SCHEDULED_EVENT_NOTES_MAX_LENGTH
              }
              value={values.notes}
              onChange={(event) =>
                updateValues({
                  notes: event.target.value,
                })
              }
              placeholder="Additional event details..."
              className={`${inputClassName} mt-1.5 resize-y`}
            />

            <div className="mt-1 flex justify-end">
              <span className="text-xs text-muted">
                {values.notes.length}/
                {SCHEDULED_EVENT_NOTES_MAX_LENGTH}
              </span>
            </div>

            <FieldError
              message={fieldErrors.notes}
            />
          </div>
        </section>
      </fieldset>


      {/* ===============================================
          SUBMISSION ERROR
      =============================================== */}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger"
          />

          <p className="text-sm text-danger">
            {submitError}
          </p>
        </div>
      )}


      {/* ===============================================
          FORM ACTIONS
      =============================================== */}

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
            <Loader2
              className="h-4 w-4 animate-spin"
            />
          )}

          {isSubmitting
            ? "Saving..."
            : mode === "create"
              ? "Create event"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}