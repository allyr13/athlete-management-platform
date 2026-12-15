"use client";

import { useId } from "react";

import {
  AlertCircle,
  CalendarDays,
  Clock,
  Info,
  Plus,
} from "lucide-react";

import {
  CLASS_DELIVERY_MODES,
  formatClassDuration,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassDeliveryMode,
} from "@repo/supabase/types/class-schedules";

import {
  createDefaultMeetingGroup,
  duplicateClassMeetingGroup,
  getClassMeetingGroupSummary,
  updateClassMeetingGroup,
  removeClassMeetingGroup,
} from "../../lib/class-meeting-groups";

import type {
  ClassMeetingGroup,
  GroupedAthleteClassFormValues,
} from "../../lib/class-meeting-groups";

import {
  MAX_CLASS_MEETINGS,
} from "../../lib/class-schedule-validation";

import {
  ClassMeetingGroupForm,
} from "./class-meeting-group-form";


// =========================================================
// PROPS
// =========================================================

type AthleteClassFormProps = {
  values: GroupedAthleteClassFormValues;

  termStartDate: string;
  termEndDate: string;

  onChange: (
    values: GroupedAthleteClassFormValues
  ) => void;

  disabled?: boolean;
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
// COMPONENT
// =========================================================

export function AthleteClassForm({
  values,

  termStartDate,
  termEndDate,

  onChange,

  disabled = false,
}: AthleteClassFormProps) {
  const id = useId();

  const isAsynchronous =
    values.deliveryMode === "online_asynchronous";

  const summary =
    getClassMeetingGroupSummary(
      values.meetingGroups
    );

  const canAddMeetingGroup =
    !isAsynchronous &&
    values.meetingGroups.length < MAX_CLASS_MEETINGS &&
    summary.totalMeetings < MAX_CLASS_MEETINGS;

  const exceedsMeetingLimit =
    summary.totalMeetings > MAX_CLASS_MEETINGS;


// =========================================================
// UPDATE FORM VALUES
// =========================================================

  function updateValues(
    changes: Partial<GroupedAthleteClassFormValues>
  ) {
    onChange({
      ...values,
      ...changes,
    });
  }


// =========================================================
// CHANGE DELIVERY MODE
// =========================================================

  function changeDeliveryMode(
    deliveryMode: ClassDeliveryMode
  ) {
    if (
      deliveryMode === values.deliveryMode
    ) {
      return;
    }

    if (
      deliveryMode === "online_asynchronous"
    ) {
      if (values.meetingGroups.length > 0) {
        const confirmed = window.confirm(
          "Asynchronous courses do not have fixed " +
          "meeting times. Changing the delivery mode " +
          "will remove the meeting groups from this " +
          "form. Continue?"
        );

        if (!confirmed) {
          return;
        }
      }

      updateValues({
        deliveryMode,
        meetingGroups: [],
      });

      return;
    }

    updateValues({
      deliveryMode,

      meetingGroups:
        values.meetingGroups.length > 0
          ? values.meetingGroups
          : [
              createDefaultMeetingGroup(
                termStartDate,
                termEndDate
              ),
            ],
    });
  }


// =========================================================
// ADD MEETING GROUP
// =========================================================

  function addMeetingGroup() {
    if (!canAddMeetingGroup) {
      return;
    }

    updateValues({
      meetingGroups: [
        ...values.meetingGroups,

        createDefaultMeetingGroup(
          termStartDate,
          termEndDate
        ),
      ],
    });
  }


// =========================================================
// UPDATE MEETING GROUP
// =========================================================

  function handleUpdateMeetingGroup(
    group: ClassMeetingGroup
  ) {
    updateValues({
      meetingGroups:
        updateClassMeetingGroup(
          values.meetingGroups,
          group
        ),
    });
  }


// =========================================================
// REMOVE MEETING GROUP
// =========================================================

  function handleRemoveMeetingGroup(
    groupId: string
  ) {
    updateValues({
      meetingGroups:
        removeClassMeetingGroup(
          values.meetingGroups,
          groupId
        ),
    });
  }


// =========================================================
// DUPLICATE MEETING GROUP
// =========================================================

  function handleDuplicateMeetingGroup(
    group: ClassMeetingGroup
  ) {
    const additionalMeetings =
      new Set(group.daysOfWeek).size;

    if (
      isAsynchronous ||
      values.meetingGroups.length >= MAX_CLASS_MEETINGS ||
      summary.totalMeetings + additionalMeetings >
        MAX_CLASS_MEETINGS
    ) {
      return;
    }

    const duplicatedGroup =
      duplicateClassMeetingGroup(group);

    const updatedGroups =
      values.meetingGroups.flatMap(
        (existingGroup) =>
          existingGroup.id === group.id
            ? [existingGroup, duplicatedGroup]
            : [existingGroup]
      );

    updateValues({
      meetingGroups: updatedGroups,
    });
  }


// =========================================================
// RENDER
// =========================================================

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-6"
    >
      {/* COURSE INFORMATION */}

      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Course information
          </h3>

          <p className="mt-1 text-xs text-muted">
            Enter the athlete&apos;s academic course details.
          </p>
        </div>


        {/* COURSE NAME */}

        <div>
          <label
            htmlFor={`${id}-course-name`}
            className={labelClassName}
          >
            Course name{" "}
            <span className="text-danger">*</span>
          </label>

          <input
            id={`${id}-course-name`}
            type="text"
            required
            maxLength={150}
            value={values.courseName}
            placeholder="e.g. General Chemistry II"
            onChange={(event) =>
              updateValues({
                courseName: event.target.value,
              })
            }
            className={inputClassName}
          />
        </div>


        {/* COURSE CODE AND DELIVERY MODE */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${id}-course-code`}
              className={labelClassName}
            >
              Course code{" "}
              <span className="font-normal text-muted">
                (optional)
              </span>
            </label>

            <input
              id={`${id}-course-code`}
              type="text"
              maxLength={50}
              value={values.courseCode}
              placeholder="e.g. CHEM 1124"
              onChange={(event) =>
                updateValues({
                  courseCode: event.target.value,
                })
              }
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor={`${id}-delivery-mode`}
              className={labelClassName}
            >
              Delivery mode
            </label>

            <select
              id={`${id}-delivery-mode`}
              value={values.deliveryMode}
              onChange={(event) =>
                changeDeliveryMode(
                  event.target.value as ClassDeliveryMode
                )
              }
              className={inputClassName}
            >
              {CLASS_DELIVERY_MODES.map((mode) => (
                <option
                  key={mode.value}
                  value={mode.value}
                >
                  {mode.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>


      {/* CLASS MEETINGS */}

      <section className="space-y-4 border-t border-border pt-5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Recurring class meetings
          </h3>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            Group weekdays with identical meeting times.
            Add separate groups for lectures, labs, or
            different meeting schedules.
          </p>
        </div>


        {/* ASYNCHRONOUS COURSE */}

        {isAsynchronous ? (
          <div className="flex items-start gap-3 rounded-xl border border-info/20 bg-info/5 p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-info" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Asynchronous course
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                This course has no fixed meeting times.
                It will appear in the athlete&apos;s course
                list but will not create recurring
                class-time conflicts.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* EXISTING MEETING GROUPS */}

            {values.meetingGroups.map(
              (group, index) => (
                <ClassMeetingGroupForm
                  key={group.id}
                  group={group}
                  index={index}
                  termStartDate={termStartDate}
                  termEndDate={termEndDate}
                  disabled={disabled}
                  canDuplicate={
                    values.meetingGroups.length <
                      MAX_CLASS_MEETINGS &&
                    summary.totalMeetings +
                      new Set(group.daysOfWeek).size <=
                      MAX_CLASS_MEETINGS
                  }
                  onChange={handleUpdateMeetingGroup}
                  onRemove={() =>
                    handleRemoveMeetingGroup(group.id)
                  }
                  onDuplicate={() =>
                    handleDuplicateMeetingGroup(group)
                  }
                />
              )
            )}


            {/* EMPTY MEETING STATE */}

            {values.meetingGroups.length === 0 && (
              <div className="rounded-xl border border-dashed border-border p-6 text-center">
                <CalendarDays className="mx-auto size-8 text-muted" />

                <p className="mt-3 text-sm font-medium text-foreground">
                  No meeting groups
                </p>

                <p className="mt-1 text-xs text-muted">
                  Add at least one recurring meeting
                  group for this course.
                </p>
              </div>
            )}


            {/* ADD MEETING GROUP */}

            <button
              type="button"
              onClick={addMeetingGroup}
              disabled={!canAddMeetingGroup}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 py-3 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="size-4" />

              Add meeting group
            </button>


            {/* MEETING LIMIT */}

            {exceedsMeetingLimit && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/5 p-3"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />

                <p className="text-xs text-danger">
                  A course cannot have more than{" "}
                  {MAX_CLASS_MEETINGS} recurring meetings.
                  Remove meetings before saving.
                </p>
              </div>
            )}


            {/* MEETING SUMMARY */}

            <div className="space-y-3 rounded-xl border border-border bg-background p-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted">
                    Meeting groups
                  </p>

                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                    {summary.totalGroups}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">
                    Recurring meetings
                  </p>

                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                    {summary.totalMeetings}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <Clock className="size-3.5" />

                    Recurring time
                  </p>

                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                    {formatClassDuration(
                      summary.totalRecurringMinutes
                    )}
                  </p>
                </div>
              </div>

              <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted">
                Recurring time assumes all meeting
                patterns occur within the same week.
                Actual weekly class time may vary based
                on effective dates.
              </p>
            </div>
          </>
        )}
      </section>


      {/* ADDITIONAL NOTES */}

      <section className="space-y-3 border-t border-border pt-5">
        <div>
          <label
            htmlFor={`${id}-notes`}
            className={labelClassName}
          >
            Additional notes{" "}
            <span className="font-normal text-muted">
              (optional)
            </span>
          </label>

          <textarea
            id={`${id}-notes`}
            rows={3}
            maxLength={2000}
            value={values.notes}
            placeholder="Additional scheduling considerations..."
            onChange={(event) =>
              updateValues({
                notes: event.target.value,
              })
            }
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />

          <p className="mt-1 text-right text-xs text-muted">
            {values.notes.length.toLocaleString()} / 2,000
          </p>
        </div>
      </section>
    </fieldset>
  );
}