"use client";

import {
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Users,
  X,
} from "lucide-react";

import type {
  ResolvedPracticeGroup,
} from "@repo/supabase/types/practice-groups";

import {
  setPracticeGroupActive,
  deletePracticeGroup,
} from "../../app/(workspace)/practice-groups/actions";


// =========================================================
// ACTION TYPES
// =========================================================

export type PracticeGroupAction =
  | "activate"
  | "deactivate"
  | "delete";


// =========================================================
// COMPONENT PROPS
// =========================================================

type PracticeGroupActionDialogProps = {
  teamId: string;

  group: ResolvedPracticeGroup;

  action: PracticeGroupAction;

  disabled?: boolean;

  iconOnly?: boolean;

  buttonLabel?: string;

  buttonClassName?: string;

  redirectAfterDelete?: string;
};


// =========================================================
// ACTION CONFIGURATION
// =========================================================

const ACTION_CONFIG = {
  activate: {
    label: "Activate group",

    title: "Activate practice group",

    pendingLabel: "Activating...",

    description:
      "Restore this practice group to active status.",

    icon: PlayCircle,

    iconClassName:
      "bg-success/10 text-success",

    buttonClassName:
      "bg-primary text-primary-foreground hover:opacity-90",
  },

  deactivate: {
    label: "Deactivate group",

    title: "Deactivate practice group",

    pendingLabel: "Deactivating...",

    description:
      "Temporarily remove this group from scheduling eligibility.",

    icon: PauseCircle,

    iconClassName:
      "bg-warning/10 text-warning",

    buttonClassName:
      "bg-primary text-primary-foreground hover:opacity-90",
  },

  delete: {
    label: "Delete group",

    title: "Delete practice group",

    pendingLabel: "Deleting...",

    description:
      "Permanently remove this practice group and its stored assignments.",

    icon: Trash2,

    iconClassName:
      "bg-danger/10 text-danger",

    buttonClassName:
      "bg-danger text-white hover:opacity-90",
  },
} as const;


// =========================================================
// SHARED STYLES
// =========================================================

const BASE_TRIGGER_CLASS_NAME =
  "inline-flex items-center justify-center " +
  "gap-2 rounded-lg border border-border " +
  "bg-surface px-3 py-2 text-sm font-medium " +
  "transition hover:bg-background " +
  "focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-primary " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const CANCEL_BUTTON_CLASS_NAME =
  "inline-flex items-center justify-center " +
  "rounded-lg border border-border bg-surface " +
  "px-4 py-2.5 text-sm font-medium " +
  "text-foreground transition hover:bg-background " +
  "disabled:cursor-not-allowed disabled:opacity-50";


// =========================================================
// PRACTICE GROUP ACTION DIALOG
// =========================================================

export function PracticeGroupActionDialog({
  teamId,

  group,

  action,

  disabled = false,

  iconOnly = false,

  buttonLabel,

  buttonClassName,

  redirectAfterDelete,
}: PracticeGroupActionDialogProps) {

  const router = useRouter();

  const config = ACTION_CONFIG[action];

  const ActionIcon = config.icon;


  // =======================================================
  // REFERENCES
  // =======================================================

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submissionLock =
    useRef(false);

  const titleId = useId();

  const descriptionId = useId();

  const confirmationId = useId();


  // =======================================================
  // LOCAL STATE
  // =======================================================

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    submitError,
    setSubmitError,
  ] = useState<string | null>(null);

  const [
    deleteConfirmation,
    setDeleteConfirmation,
  ] = useState("");


  // =======================================================
  // ACTION AVAILABILITY
  // =======================================================

  const isActionAvailable =
    action === "activate"
      ? !group.isActive
      : action === "deactivate"
        ? group.isActive
        : true;

  const isDisabled =
    disabled ||
    isSubmitting ||
    !isActionAvailable;


  // =======================================================
  // DELETE CONFIRMATION
  // =======================================================

  const isDeleteConfirmed =
    action !== "delete" ||
    deleteConfirmation === group.name;


  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function handleOpen(): void {
    const dialog = dialogRef.current;

    if (
      isDisabled ||
      submissionLock.current ||
      !dialog ||
      dialog.open
    ) {
      return;
    }

    setSubmitError(null);

    setDeleteConfirmation("");

    dialog.showModal();
  }


  // =======================================================
  // CLOSE DIALOG
  // =======================================================

  function closeDialog(): void {
    dialogRef.current?.close();

    setSubmitError(null);

    setDeleteConfirmation("");
  }


  // =======================================================
  // REQUEST CLOSE
  // =======================================================

  function requestClose(): void {
    if (
      isSubmitting ||
      submissionLock.current
    ) {
      return;
    }

    closeDialog();
  }


  // =======================================================
  // HANDLE BACKDROP CLICK
  // =======================================================

  function handleBackdropClick(
    event: MouseEvent<HTMLDialogElement>
  ): void {
    if (
      event.target ===
      event.currentTarget
    ) {
      requestClose();
    }
  }


  // =======================================================
  // EXECUTE ACTION
  // =======================================================

  async function handleConfirm(): Promise<void> {

    // =====================================================
    // PREVENT INVALID OR DUPLICATE SUBMISSIONS
    // =====================================================

    if (
      submissionLock.current ||
      isDisabled ||
      !isDeleteConfirmed
    ) {
      return;
    }

    submissionLock.current = true;

    setIsSubmitting(true);

    setSubmitError(null);

    try {

      // ===================================================
      // EXECUTE SERVER ACTION
      // ===================================================

      const result =
        action === "delete"
          ? await deletePracticeGroup(
              teamId,
              group.id
            )
          : await setPracticeGroupActive(
              teamId,
              group.id,
              action === "activate"
            );


      // ===================================================
      // HANDLE SERVER ERROR
      // ===================================================

      if (!result.success) {
        setSubmitError(
          result.error
        );

        return;
      }


      // ===================================================
      // CLOSE SUCCESSFUL DIALOG
      // ===================================================

      closeDialog();


      // ===================================================
      // REFRESH OR REDIRECT
      // ===================================================

      if (
        action === "delete" &&
        redirectAfterDelete
      ) {
        router.replace(
          redirectAfterDelete
        );
      }

      router.refresh();

    } catch (error) {
      console.error(
        `Practice group ${action} failed:`,
        error
      );

      setSubmitError(
        "Unable to confirm the operation. " +
        "Refresh the page before retrying."
      );

    } finally {
      submissionLock.current = false;

      setIsSubmitting(false);
    }
  }


  // =======================================================
  // TRIGGER STYLING
  // =======================================================

  const triggerClassName =
    buttonClassName ??
    (
      BASE_TRIGGER_CLASS_NAME +
      (
        action === "delete"
          ? " text-danger"
          : " text-foreground"
      )
    );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>

      {/* =================================================
          ACTION TRIGGER
      ================================================= */}

      <button
        type="button"
        disabled={isDisabled}
        onClick={handleOpen}
        aria-label={`${config.label}: ${group.name}`}
        title={`${config.label}: ${group.name}`}
        className={triggerClassName}
      >
        <ActionIcon className="h-4 w-4 shrink-0" />

        {!iconOnly &&
          (buttonLabel ?? config.label)}
      </button>


      {/* =================================================
          CONFIRMATION DIALOG
      ================================================= */}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={isSubmitting}
        onClick={handleBackdropClick}
        onCancel={(event) => {
          event.preventDefault();

          requestClose();
        }}
        className="
          fixed inset-0 m-auto
          max-h-[calc(100dvh-2rem)]
          w-[calc(100%-2rem)] max-w-lg
          overflow-visible border-0
          bg-transparent p-0
          text-foreground
          backdrop:bg-black/50
          backdrop:backdrop-blur-[2px]
        "
      >

        <div
          className="
            max-h-[calc(100dvh-2rem)]
            overflow-y-auto rounded-2xl
            border border-border
            bg-surface shadow-2xl
          "
        >

          {/* =============================================
              GROUP COLOR ACCENT
          ============================================= */}

          <div
            className="h-1"
            style={{
              backgroundColor:
                action === "delete"
                  ? "var(--danger)"
                  : group.color,
            }}
          />


          {/* =============================================
              DIALOG HEADER
          ============================================= */}

          <header
            className="
              flex items-start
              justify-between gap-4
              border-b border-border
              p-5 sm:p-6
            "
          >
            <div className="flex min-w-0 items-start gap-3">

              <div
                className={`
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl
                  ${config.iconClassName}
                `}
              >
                <ActionIcon className="h-5 w-5" />
              </div>

              <div className="min-w-0">

                <h2
                  id={titleId}
                  className="
                    text-lg font-semibold
                    text-foreground
                  "
                >
                  {config.title}
                </h2>

                <p
                  id={descriptionId}
                  className="
                    mt-1 text-sm
                    leading-relaxed text-muted
                  "
                >
                  {config.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close confirmation dialog"
              disabled={isSubmitting}
              onClick={requestClose}
              className="
                flex h-8 w-8 shrink-0
                items-center justify-center
                rounded-lg text-muted
                transition hover:bg-background
                hover:text-foreground
                disabled:opacity-50
              "
            >
              <X className="h-5 w-5" />
            </button>
          </header>


          {/* =============================================
              DIALOG CONTENT
          ============================================= */}

          <div className="space-y-5 p-5 sm:p-6">

            {/* GROUP SUMMARY */}

            <section
              className="
                rounded-xl border border-border
                bg-background p-4
              "
            >
              <div className="flex items-start gap-3">

                <span
                  className="
                    mt-1 h-3 w-3 shrink-0
                    rounded-full
                  "
                  style={{
                    backgroundColor: group.color,
                  }}
                />

                <div className="min-w-0 flex-1">

                  <h3 className="break-words text-sm font-semibold text-foreground">
                    {group.name}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-3">

                    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                      <Users className="h-3.5 w-3.5" />

                      {group.athleteCount}{" "}
                      {group.athleteCount === 1
                        ? "athlete"
                        : "athletes"}
                    </span>

                    <span
                      className={`
                        inline-flex items-center
                        gap-1.5 text-xs font-medium
                        ${
                          group.isActive
                            ? "text-success"
                            : "text-muted"
                        }
                      `}
                    >
                      <span
                        className={`
                          h-1.5 w-1.5 rounded-full
                          ${
                            group.isActive
                              ? "bg-success"
                              : "bg-muted"
                          }
                        `}
                      />

                      {group.isActive
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>
            </section>


            {/* ===========================================
                ACTIVATION INFORMATION
            =========================================== */}

            {action === "activate" && (
              <section className="space-y-3">

                <div className="flex items-start gap-3">

                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />

                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Restore active membership
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Existing group configuration
                      and assignments will be preserved.
                    </p>
                  </div>
                </div>

                {group.isEmpty ? (
                  <div
                    className="
                      flex items-start gap-3
                      rounded-lg border
                      border-warning/20
                      bg-warning/5 p-3
                    "
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

                    <div>
                      <p className="text-sm font-medium text-warning">
                        This group has no current members
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        You can activate this group,
                        but it will remain ineligible
                        for scheduling until it
                        contains eligible athletes.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">

                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />

                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Restore scheduling eligibility
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        This group can be selected
                        for future scheduling.
                        Athlete availability must
                        still be evaluated separately.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}


            {/* ===========================================
                DEACTIVATION INFORMATION
            =========================================== */}

            {action === "deactivate" && (
              <section className="space-y-3">

                <div className="flex items-start gap-3">

                  <PauseCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Remove scheduling eligibility
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      This group will no longer
                      be eligible for new scheduling
                      operations while inactive.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">

                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />

                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Preserve group configuration
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      All existing settings and
                      stored assignments will remain
                      intact. You can reactivate
                      this group at any time.
                    </p>
                  </div>
                </div>
              </section>
            )}


            {/* ===========================================
                DELETION INFORMATION
            =========================================== */}

            {action === "delete" && (
              <section className="space-y-4">

                <div
                  className="
                    flex items-start gap-3
                    rounded-xl border
                    border-danger/30
                    bg-danger/5 p-4
                  "
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />

                  <div className="space-y-2">

                    <h3 className="text-sm font-semibold text-danger">
                      This action cannot be undone
                    </h3>

                    <p className="text-sm leading-relaxed text-muted">
                      Deleting this practice group
                      permanently removes:
                    </p>

                    <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                      <li>
                        Group configuration
                      </li>

                      <li>
                        Stored position assignments
                      </li>

                      <li>
                        Stored athlete assignments
                      </li>
                    </ul>

                    <p className="text-xs leading-relaxed text-muted">
                      Athlete profiles, roster records,
                      academic schedules, and individual
                      availability rules will not
                      be deleted.
                    </p>
                  </div>
                </div>


                {/* DEACTIVATION ALTERNATIVE */}

                {group.isActive && (
                  <div
                    className="
                      rounded-lg border
                      border-border bg-background p-3
                    "
                  >
                    <p className="text-sm font-medium text-foreground">
                      Only removing this group temporarily?
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Consider deactivating it instead.
                      This preserves its configuration
                      for future use.
                    </p>
                  </div>
                )}


                {/* DELETE CONFIRMATION INPUT */}

                <div className="space-y-2">

                  <label
                    htmlFor={confirmationId}
                    className="text-sm font-medium text-foreground"
                  >
                    Type the group name to confirm
                  </label>

                  <p className="break-all text-sm font-semibold text-foreground">
                    {group.name}
                  </p>

                  <input
                    id={confirmationId}
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={isSubmitting}
                    value={deleteConfirmation}
                    onChange={(event) => {
                      setDeleteConfirmation(
                        event.target.value
                      );

                      setSubmitError(null);
                    }}
                    placeholder="Enter group name"
                    className="
                      w-full rounded-lg
                      border border-border
                      bg-surface px-3 py-2.5
                      text-sm text-foreground
                      outline-none
                      placeholder:text-muted
                      focus:border-danger
                      focus:ring-2
                      focus:ring-danger/20
                      disabled:opacity-50
                    "
                  />

                  {deleteConfirmation.length > 0 &&
                    !isDeleteConfirmed && (
                      <p className="text-xs text-muted">
                        The entered name must exactly
                        match the practice group name.
                      </p>
                    )}
                </div>
              </section>
            )}


            {/* ===========================================
                SERVER ERROR
            =========================================== */}

            {submitError && (
              <div
                role="alert"
                className="
                  flex items-start gap-3
                  rounded-lg border
                  border-danger/30
                  bg-danger/5 p-3
                "
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />

                <p className="text-sm text-danger">
                  {submitError}
                </p>
              </div>
            )}
          </div>


          {/* =============================================
              DIALOG FOOTER
          ============================================= */}

          <footer
            className="
              flex flex-wrap items-center
              justify-end gap-3
              border-t border-border
              bg-background p-5 sm:px-6
            "
          >
            <button
              type="button"
              autoFocus
              disabled={isSubmitting}
              onClick={requestClose}
              className={CANCEL_BUTTON_CLASS_NAME}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={
                isDisabled ||
                !isDeleteConfirmed
              }
              onClick={handleConfirm}
              className={`
                inline-flex items-center
                justify-center gap-2
                rounded-lg px-4 py-2.5
                text-sm font-medium
                transition
                disabled:cursor-not-allowed
                disabled:opacity-50
                ${config.buttonClassName}
              `}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ActionIcon className="h-4 w-4" />
              )}

              {isSubmitting
                ? config.pendingLabel
                : config.label}
            </button>
          </footer>
        </div>
      </dialog>
    </>
  );
}