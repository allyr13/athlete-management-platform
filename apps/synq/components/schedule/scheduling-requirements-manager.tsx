
"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import Link from "next/link";

import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import {
  formatScheduledEventType,
  formatScheduledEventDuration,
} from "@repo/supabase/types/scheduled-events";

import {
  formatSchedulingWeekdays,
  formatSchedulingPriority,
  type ResolvedSchedulingRequirement,
} from "@repo/supabase/types/scheduling-requirements";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  SchedulingRequirementFormValues,
} from "@/lib/scheduling-requirement-validation";

import {
  createSchedulingRequirement,
  updateSchedulingRequirement,
  setSchedulingRequirementStatus,
  deleteSchedulingRequirement,
} from "@/app/(workspace)/schedule/requirements/actions";

import {
  SchedulingRequirementForm,
} from "./scheduling-requirement-form";


// =========================================================
// PROPS
// =========================================================

type SchedulingRequirementsManagerProps = {
  teamId: string;

  teamName: string;

  requirements:
    readonly ResolvedSchedulingRequirement[];

  groups:
    readonly ResolvedPracticeGroup[];

  canManage: boolean;
};

type RequirementFilter =
  | "all"
  | "active"
  | "inactive"
  | "warnings";

type RequirementDialog =
  | {
      mode: "create";
    }
  | {
      mode: "edit";
      requirement: ResolvedSchedulingRequirement;
    }
  | {
      mode: "delete";
      requirement: ResolvedSchedulingRequirement;
    };


// =========================================================
// STYLES
// =========================================================

const primaryButtonClassName =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-lg bg-primary px-4 py-2.5 text-sm " +
  "font-semibold text-primary-foreground transition " +
  "hover:opacity-90 disabled:cursor-not-allowed " +
  "disabled:opacity-50";

const secondaryButtonClassName =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-lg border border-border bg-surface " +
  "px-3 py-2 text-sm font-medium text-foreground " +
  "transition hover:bg-background " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const iconButtonClassName =
  "inline-flex h-9 w-9 items-center justify-center " +
  "rounded-lg border border-border bg-surface " +
  "text-muted transition hover:bg-background " +
  "hover:text-foreground disabled:opacity-50";


// =========================================================
// DEFAULT FORM VALUES
// =========================================================

function createDefaultFormValues():
  SchedulingRequirementFormValues {
  return {
    name: "",

    description: "",

    eventType: "practice",

    location: "",

    notes: "",

    durationMinutes: 60,

    sessionsPerWeek: 1,

    allowedDays: [1, 2, 3, 4, 5],

    preferredDays: [],

    earliestStartTime: "08:00",

    latestEndTime: "18:00",

    priority: 3,

    maxSessionsPerDay: 1,

    minDaysBetweenSessions: 0,

    practiceGroupIds: [],

    sortOrder: 0,

    isActive: true,
  };
}


// =========================================================
// EDIT FORM VALUES
// =========================================================

function getRequirementFormValues(
  requirement: ResolvedSchedulingRequirement
): SchedulingRequirementFormValues {
  return {
    name: requirement.name,

    description:
      requirement.description ?? "",

    eventType:
      requirement.eventType,

    location:
      requirement.location ?? "",

    notes:
      requirement.notes ?? "",

    durationMinutes:
      requirement.durationMinutes,

    sessionsPerWeek:
      requirement.sessionsPerWeek,

    allowedDays: [
      ...requirement.allowedDays,
    ],

    preferredDays: [
      ...requirement.preferredDays,
    ],

    earliestStartTime:
      requirement.earliestStartTime.slice(0, 5),

    latestEndTime:
      requirement.latestEndTime.slice(0, 5),

    priority:
      requirement.priority,

    maxSessionsPerDay:
      requirement.maxSessionsPerDay,

    minDaysBetweenSessions:
      requirement.minDaysBetweenSessions,

    practiceGroupIds: [
      ...requirement.practiceGroupIds,
    ],

    sortOrder:
      requirement.sortOrder,

    isActive:
      requirement.isActive,
  };
}


// =========================================================
// FORMAT TIME
// =========================================================

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  if (
    hours === undefined ||
    minutes === undefined ||
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes)
  ) {
    return time;
  }

  if (hours === 24) {
    return "12:00 AM";
  }

  const period = hours >= 12 ? "PM" : "AM";

  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}


// =========================================================
// REQUIREMENT WARNINGS
// =========================================================

function getRequirementWarnings(
  requirement: ResolvedSchedulingRequirement
): string[] {
  const warnings: string[] = [];

  if (requirement.hasInactivePracticeGroups) {
    warnings.push(
      "Contains inactive practice groups."
    );
  }

  if (requirement.hasUnresolvedPracticeGroups) {
    warnings.push(
      "Contains unavailable practice groups."
    );
  }

  if (requirement.hasEmptyPracticeGroups) {
    warnings.push(
      "One or more practice groups are empty."
    );
  }

  if (!requirement.hasParticipants) {
    warnings.push(
      "No participating athletes."
    );
  }

  if (!requirement.hasFeasibleFrequency) {
    warnings.push(
      "Weekly frequency exceeds the available scheduling capacity."
    );
  }

  if (!requirement.hasFeasibleTimeWindow) {
    warnings.push(
      "Session duration exceeds the allowed time window."
    );
  }

  return warnings;
}


// =========================================================
// REQUIREMENT CARD
// =========================================================

function RequirementCard({
  requirement,
  canManage,
  isBusy,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  requirement: ResolvedSchedulingRequirement;
  canManage: boolean;
  isBusy: boolean;
  onEdit: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
}) {
  const warnings =
    getRequirementWarnings(requirement);

  return (
    <article className="space-y-4 rounded-xl border border-border bg-surface p-5">

      {/* HEADER */}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-base font-semibold text-foreground">
              {requirement.name}
            </h3>

            {requirement.isActive ? (
              <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                Active
              </span>
            ) : (
              <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted">
                Inactive
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-muted">
            {formatScheduledEventType(
              requirement.eventType
            )}

            {" · "}

            {formatSchedulingPriority(
              requirement.priority
            )} priority
          </p>

          {requirement.description && (
            <p className="mt-2 break-words text-sm text-muted">
              {requirement.description}
            </p>
          )}
        </div>

        {canManage && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              title="Edit requirement"
              aria-label={`Edit ${requirement.name}`}
              disabled={isBusy}
              onClick={onEdit}
              className={iconButtonClassName}
            >
              <Pencil className="h-4 w-4" />
            </button>

            <button
              type="button"
              title={
                requirement.isActive
                  ? "Deactivate requirement"
                  : "Activate requirement"
              }
              aria-label={
                requirement.isActive
                  ? `Deactivate ${requirement.name}`
                  : `Activate ${requirement.name}`
              }
              disabled={isBusy}
              onClick={onToggleStatus}
              className={iconButtonClassName}
            >
              <Power
                className={`h-4 w-4 ${
                  requirement.isActive
                    ? "text-success"
                    : "text-muted"
                }`}
              />
            </button>

            <button
              type="button"
              title="Delete requirement"
              aria-label={`Delete ${requirement.name}`}
              disabled={isBusy}
              onClick={onDelete}
              className={`${iconButtonClassName} hover:border-danger/30 hover:text-danger`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>


      {/* SESSION STATISTICS */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-xs text-muted">
            Duration
          </p>

          <p className="mt-1 text-sm font-semibold text-foreground">
            {formatScheduledEventDuration(
              requirement.durationMinutes
            )}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-xs text-muted">
            Weekly sessions
          </p>

          <p className="mt-1 text-sm font-semibold text-foreground">
            {requirement.sessionsPerWeek}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-xs text-muted">
            Weekly duration
          </p>

          <p className="mt-1 text-sm font-semibold text-foreground">
            {formatScheduledEventDuration(
              requirement.weeklyRequiredMinutes
            )}
          </p>
        </div>
      </div>


      {/* SCHEDULING WINDOW */}

      <div className="space-y-2 text-sm">
        <div className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted" />

          <div>
            <p className="text-foreground">
              {formatSchedulingWeekdays(
                requirement.allowedDays
              )}
            </p>

            {requirement.preferredDays.length > 0 && (
              <p className="mt-0.5 text-xs text-muted">
                Preferred:{" "}
                {formatSchedulingWeekdays(
                  requirement.preferredDays
                )}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-muted" />

          <p className="text-foreground">
            {formatTime(
              requirement.earliestStartTime
            )}

            {" – "}

            {formatTime(
              requirement.latestEndTime
            )}
          </p>
        </div>

        {requirement.location && (
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-muted" />

            <p className="break-words text-foreground">
              {requirement.location}
            </p>
          </div>
        )}
      </div>


      {/* PRACTICE GROUPS */}

      <div className="space-y-2 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-4 w-4" />

            {requirement.practiceGroupCount}{" "}
            {requirement.practiceGroupCount === 1
              ? "group"
              : "groups"}
          </span>

          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4" />

            {requirement.athleteCount}{" "}
            {requirement.athleteCount === 1
              ? "athlete"
              : "athletes"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {requirement.practiceGroups.map(
            (group) => (
              <span
                key={group.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: group.color,
                  }}
                />

                {group.name}
              </span>
            )
          )}
        </div>
      </div>


      {/* ELIGIBILITY */}

      {requirement.isActive && (
        <>
          {requirement.isSchedulable ? (
            <div className="flex items-center gap-2 text-xs font-medium text-success">
              <CheckCircle2 className="h-4 w-4" />

              Ready for schedule generation
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-warning/30 bg-warning/10 p-3">
              <div className="flex items-center gap-2 text-sm font-medium text-warning">
                <AlertTriangle className="h-4 w-4 shrink-0" />

                Requires attention
              </div>

              {warnings.length > 0 ? (
                <ul className="space-y-1 pl-6 text-xs text-muted">
                  {warnings.map((warning) => (
                    <li
                      key={warning}
                      className="list-disc"
                    >
                      {warning}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted">
                  Review the requirement settings
                  before generating a schedule.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </article>
  );
}


// =========================================================
// REQUIREMENTS MANAGER
// =========================================================

export function SchedulingRequirementsManager({
  teamId,
  teamName,
  requirements,
  groups,
  canManage,
}: SchedulingRequirementsManagerProps) {
  const router = useRouter();

  const dialogTitleId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const pendingRef = useRef(false);

  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState<RequirementFilter>("all");

  const [dialog, setDialog] =
    useState<RequirementDialog | null>(null);

  const [values, setValues] =
    useState<SchedulingRequirementFormValues>(
      createDefaultFormValues
    );

  const [initialValues, setInitialValues] =
    useState<SchedulingRequirementFormValues>(
      createDefaultFormValues
    );

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState<string | null>(null);

  const [pageError, setPageError] =
    useState<string | null>(null);


  // =======================================================
  // FILTERS
  // =======================================================

  const activeGroups = groups.filter(
    (group) => group.isActive
  );

  const activeRequirements =
    requirements.filter(
      (requirement) => requirement.isActive
    );

  const inactiveRequirements =
    requirements.filter(
      (requirement) => !requirement.isActive
    );

  const warningRequirements =
    activeRequirements.filter(
      (requirement) =>
        !requirement.isSchedulable
    );

  const normalizedSearch =
    search.trim().toLowerCase();

  const filteredRequirements =
    requirements.filter((requirement) => {
      if (
        filter === "active" &&
        !requirement.isActive
      ) {
        return false;
      }

      if (
        filter === "inactive" &&
        requirement.isActive
      ) {
        return false;
      }

      if (
        filter === "warnings" &&
        (
          !requirement.isActive ||
          requirement.isSchedulable
        )
      ) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return [
        requirement.name,
        requirement.description ?? "",
        requirement.location ?? "",
        formatScheduledEventType(
          requirement.eventType
        ),
        ...requirement.practiceGroups.map(
          (group) => group.name
        ),
      ].some((value) =>
        value
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });

  const filters: {
    value: RequirementFilter;
    label: string;
    count: number;
  }[] = [
    {
      value: "all",
      label: "All",
      count: requirements.length,
    },
    {
      value: "active",
      label: "Active",
      count: activeRequirements.length,
    },
    {
      value: "inactive",
      label: "Inactive",
      count: inactiveRequirements.length,
    },
    {
      value: "warnings",
      label: "Needs attention",
      count: warningRequirements.length,
    },
  ];

  const hasChanges =
    JSON.stringify(values) !==
    JSON.stringify(initialValues);


  // =======================================================
  // DIALOG MANAGEMENT
  // =======================================================

  function openCreateDialog() {
    if (
      !canManage ||
      pendingRef.current ||
      activeGroups.length === 0
    ) {
      return;
    }

    const defaults =
      createDefaultFormValues();

    setValues(defaults);
    setInitialValues(defaults);

    setSubmitError(null);
    setPageError(null);

    setDialog({
      mode: "create",
    });

    dialogRef.current?.showModal();
  }

  function openEditDialog(
    requirement: ResolvedSchedulingRequirement
  ) {
    if (!canManage || pendingRef.current) {
      return;
    }

    const defaults =
      getRequirementFormValues(requirement);

    setValues(defaults);
    setInitialValues(defaults);

    setSubmitError(null);
    setPageError(null);

    setDialog({
      mode: "edit",
      requirement,
    });

    dialogRef.current?.showModal();
  }

  function openDeleteDialog(
    requirement: ResolvedSchedulingRequirement
  ) {
    if (!canManage || pendingRef.current) {
      return;
    }

    setSubmitError(null);
    setPageError(null);

    setDialog({
      mode: "delete",
      requirement,
    });

    dialogRef.current?.showModal();
  }

  function closeDialog(force = false) {
    if (pendingRef.current && !force) {
      return;
    }

    dialogRef.current?.close();

    setDialog(null);
    setSubmitError(null);
  }


  // =======================================================
  // CREATE AND UPDATE
  // =======================================================

  async function handleSubmit(
    nextValues: SchedulingRequirementFormValues
  ) {
    if (
      !canManage ||
      !dialog ||
      dialog.mode === "delete" ||
      pendingRef.current
    ) {
      return;
    }

    pendingRef.current = true;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result =
        dialog.mode === "create"
          ? await createSchedulingRequirement(
              teamId,
              nextValues
            )
          : await updateSchedulingRequirement(
              teamId,
              {
                ...nextValues,

                schedulingRequirementId:
                  dialog.requirement.id,
              }
            );

      if (!result.success) {
        setSubmitError(result.error);

        return;
      }

      closeDialog(true);

      router.refresh();
    } catch (error) {
      console.error(
        "Scheduling requirement submission failed:",
        error
      );

      setSubmitError(
        "Unable to save the requirement. Please try again."
      );
    } finally {
      pendingRef.current = false;

      setIsSubmitting(false);
    }
  }


  // =======================================================
  // ACTIVATE / DEACTIVATE
  // =======================================================

  async function handleToggleStatus(
    requirement: ResolvedSchedulingRequirement
  ) {
    if (!canManage || pendingRef.current) {
      return;
    }

    pendingRef.current = true;

    setIsSubmitting(true);
    setPageError(null);

    try {
      const result =
        await setSchedulingRequirementStatus(
          teamId,
          requirement.id,
          !requirement.isActive
        );

      if (!result.success) {
        setPageError(result.error);

        return;
      }

      router.refresh();
    } catch (error) {
      console.error(
        "Requirement status update failed:",
        error
      );

      setPageError(
        "Unable to update the requirement status."
      );
    } finally {
      pendingRef.current = false;

      setIsSubmitting(false);
    }
  }


  // =======================================================
  // DELETE
  // =======================================================

  async function handleDelete() {
    if (
      !canManage ||
      dialog?.mode !== "delete" ||
      pendingRef.current
    ) {
      return;
    }

    pendingRef.current = true;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result =
        await deleteSchedulingRequirement(
          teamId,
          dialog.requirement.id
        );

      if (!result.success) {
        setSubmitError(result.error);

        return;
      }

      closeDialog(true);

      router.refresh();
    } catch (error) {
      console.error(
        "Requirement deletion failed:",
        error
      );

      setSubmitError(
        "Unable to delete the requirement."
      );
    } finally {
      pendingRef.current = false;

      setIsSubmitting(false);
    }
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div className="space-y-5">

      {/* TOOLBAR */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Weekly requirements
          </h2>

          <p className="mt-1 text-sm text-muted">
            Manage recurring sessions for {teamName}.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateDialog}
            disabled={
              isSubmitting ||
              activeGroups.length === 0
            }
            className={primaryButtonClassName}
          >
            <Plus className="h-4 w-4" />

            Add requirement
          </button>
        )}
      </div>


      {/* NO PRACTICE GROUPS */}

      {canManage && activeGroups.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Practice groups required
              </p>

              <p className="mt-1 text-xs text-muted">
                Create or activate a practice group
                before adding scheduling requirements.
              </p>
            </div>
          </div>

          <Link
            href="/practice-groups"
            className={secondaryButtonClassName}
          >
            Manage practice groups
          </Link>
        </div>
      )}


      {/* PAGE ERROR */}

      {pageError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-danger/30 bg-danger/10 p-3"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />

            <p className="text-sm text-danger">
              {pageError}
            </p>
          </div>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setPageError(null)}
            className="text-danger"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}


      {/* SEARCH AND FILTERS */}

      {requirements.length > 0 && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />

            <input
              type="search"
              aria-label="Search scheduling requirements"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search requirements..."
              className="w-full rounded-lg border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() =>
                  setFilter(item.value)
                }
                className={[
                  "rounded-lg border px-3 py-2",
                  "text-xs font-medium transition",
                  filter === item.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-muted hover:border-primary",
                ].join(" ")}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>
        </div>
      )}


      {/* REQUIREMENTS LIST */}

      {filteredRequirements.length > 0 ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredRequirements.map(
            (requirement) => (
              <RequirementCard
                key={requirement.id}
                requirement={requirement}
                canManage={canManage}
                isBusy={isSubmitting}
                onEdit={() =>
                  openEditDialog(requirement)
                }
                onToggleStatus={() =>
                  handleToggleStatus(requirement)
                }
                onDelete={() =>
                  openDeleteDialog(requirement)
                }
              />
            )
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
          <CalendarDays className="mx-auto mb-3 h-9 w-9 text-muted" />

          <h3 className="font-semibold text-foreground">
            {requirements.length === 0
              ? "No scheduling requirements"
              : "No matching requirements"}
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {requirements.length === 0
              ? "Define your team's weekly practices, lifts, bullpens, and other recurring sessions."
              : "Try changing your search or selected filter."}
          </p>

          {requirements.length === 0 &&
            canManage &&
            activeGroups.length > 0 && (
              <button
                type="button"
                onClick={openCreateDialog}
                disabled={isSubmitting}
                className={`${primaryButtonClassName} mt-5`}
              >
                <Plus className="h-4 w-4" />

                Create first requirement
              </button>
            )}

          {requirements.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className={`${secondaryButtonClassName} mt-5`}
            >
              Clear filters
            </button>
          )}
        </div>
      )}


      {/* REQUIREMENT DIALOG */}

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onCancel={(event) => {
          event.preventDefault();

          closeDialog();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >
        {dialog && (
          <div className="flex max-h-[90dvh] flex-col">

            {/* DIALOG HEADER */}

            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border p-5">
              <div>
                <h2
                  id={dialogTitleId}
                  className="text-lg font-semibold text-foreground"
                >
                  {dialog.mode === "create"
                    ? "Create scheduling requirement"
                    : dialog.mode === "edit"
                      ? "Edit scheduling requirement"
                      : "Delete scheduling requirement"}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {teamName}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close dialog"
                disabled={isSubmitting}
                onClick={() => closeDialog()}
                className={iconButtonClassName}
              >
                <X className="h-4 w-4" />
              </button>
            </div>


            {/* DIALOG CONTENT */}

            <div className="overflow-y-auto p-5">
              {dialog.mode !== "delete" ? (
                <SchedulingRequirementForm
                  key={
                    dialog.mode === "create"
                      ? "create"
                      : dialog.requirement.id
                  }
                  mode={dialog.mode}
                  values={values}
                  groups={groups}
                  onChange={setValues}
                  onSubmit={handleSubmit}
                  onCancel={() => closeDialog()}
                  isSubmitting={isSubmitting}
                  submitError={submitError}
                  hasChanges={hasChanges}
                />
              ) : (
                <div className="space-y-5">
                  <div className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/10 p-4">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />

                    <div>
                      <p className="font-semibold text-foreground">
                        Delete {dialog.requirement.name}?
                      </p>

                      <p className="mt-2 text-sm text-muted">
                        This permanently removes the
                        requirement from future automatic
                        schedule generation. Existing
                        calendar events will not be deleted.
                      </p>
                    </div>
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="text-sm text-danger"
                    >
                      {submitError}
                    </p>
                  )}

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => closeDialog()}
                      className={secondaryButtonClassName}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleDelete}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}

                      {isSubmitting
                        ? "Deleting..."
                        : "Delete requirement"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
