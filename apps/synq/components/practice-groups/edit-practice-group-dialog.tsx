"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  Pencil,
  X,
} from "lucide-react";

import type {
  PracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  updatePracticeGroup,
} from "../../app/(workspace)/practice-groups/actions";

import {
  createEditPracticeGroupForm,
  hasPracticeGroupFormChanges,
  toUpdatePracticeGroupInput,
  validatePracticeGroupForm,
  type PracticeGroupFormContext,
  type PracticeGroupFormValues,
  type PracticeGroupEditFormState,
} from "../../lib/practice-group-form";

import {
  PracticeGroupForm,
  type PracticeGroupSelectablePosition,
} from "./practice-group-form";

import {
  PracticeGroupMembershipPreview,
} from "./practice-group-membership-preview";


// =========================================================
// COMPONENT PROPS
// =========================================================

type EditPracticeGroupDialogProps = {
  teamId: string;

  organizationId: string;

  teamName: string;

  group: PracticeGroup;

  roster: readonly RosterAthlete[];

  availablePositions:
    readonly PracticeGroupSelectablePosition[];

  disabled?: boolean;

  buttonLabel?: string;

  buttonClassName?: string;

  iconOnly?: boolean;
};


// =========================================================
// DEFAULT BUTTON STYLES
// =========================================================

const DEFAULT_BUTTON_CLASS_NAME =
  "inline-flex items-center justify-center " +
  "gap-2 rounded-lg border border-border " +
  "bg-surface px-3 py-2 text-sm font-medium " +
  "text-foreground transition hover:bg-background " +
  "disabled:cursor-not-allowed disabled:opacity-50";


// =========================================================
// EDIT PRACTICE GROUP DIALOG
// =========================================================

export function EditPracticeGroupDialog({
  teamId,

  organizationId,

  teamName,

  group,

  roster,

  availablePositions,

  disabled = false,

  buttonLabel = "Edit group",

  buttonClassName = DEFAULT_BUTTON_CLASS_NAME,

  iconOnly = false,
}: EditPracticeGroupDialogProps) {

  const router = useRouter();


  // =======================================================
  // DIALOG REFERENCES
  // =======================================================

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submissionLock =
    useRef(false);

  const titleId = useId();

  const descriptionId = useId();


  // =======================================================
  // FORM CONTEXT
  // =======================================================

  const context =
    useMemo<PracticeGroupFormContext>(
      () => ({
        teamId,

        organizationId,

        roster,

        availablePositions,
      }),

      [
        teamId,

        organizationId,

        roster,

        availablePositions,
      ]
    );


  // =======================================================
  // EDIT FORM STATE
  // =======================================================

  const [
    editState,
    setEditState,
  ] = useState<PracticeGroupEditFormState>(
    () =>
      createEditPracticeGroupForm(
        group,
        context
      )
  );

  const [
    values,
    setValues,
  ] = useState<PracticeGroupFormValues>(
    () =>
      createEditPracticeGroupForm(
        group,
        context
      ).values
  );

  const [
    isOpen,
    setIsOpen,
  ] = useState(false);

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    submitError,
    setSubmitError,
  ] = useState<string | null>(null);

  const [
    formVersion,
    setFormVersion,
  ] = useState(0);


  // =======================================================
  // UNSAVED CHANGES
  // =======================================================

  const hasUserChanges =
    hasPracticeGroupFormChanges(
      editState.values,
      values
    );

  const hasChanges =
    hasPracticeGroupFormChanges(
      editState.originalValues,
      values
    ) ||
    editState.requiresAssignmentCleanup;


  // =======================================================
  // HISTORICAL ASSIGNMENTS
  // =======================================================

  const excludedAthleteNames =
    editState.excludedAthletes.map(
      (athlete) =>
        athlete.displayName
    );

  const excludedAthleteCount =
    editState.excludedTeamAthleteIds.length;

  const invalidPositionCount =
    editState.invalidPositionIds.length;


  // =======================================================
  // RESET FORM
  // =======================================================

  function resetForm(): void {
    const nextState =
      createEditPracticeGroupForm(
        group,
        context
      );

    setEditState(nextState);

    setValues(nextState.values);

    setSubmitError(null);

    setFormVersion(
      (current) => current + 1
    );
  }


  // =======================================================
  // OPEN DIALOG
  // =======================================================

  function handleOpen(): void {
    const dialog = dialogRef.current;

    if (
      disabled ||
      submissionLock.current ||
      !dialog ||
      dialog.open
    ) {
      return;
    }

    resetForm();

    dialog.showModal();

    setIsOpen(true);
  }


  // =======================================================
  // CLOSE DIALOG
  // =======================================================

  function closeDialog(): void {
    dialogRef.current?.close();

    setIsOpen(false);

    setSubmitError(null);
  }


  // =======================================================
  // REQUEST DIALOG CLOSE
  // =======================================================

  function requestClose(): void {
    if (
      isSubmitting ||
      submissionLock.current
    ) {
      return;
    }

    if (hasUserChanges) {
      const confirmed =
        window.confirm(
          "You have unsaved changes. " +
          "Discard changes to this practice group?"
        );

      if (!confirmed) {
        return;
      }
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
  // HANDLE FORM CHANGES
  // =======================================================

  function handleChange(
    nextValues: PracticeGroupFormValues
  ): void {
    if (submissionLock.current) {
      return;
    }

    setSubmitError(null);

    setValues(nextValues);
  }


  // =======================================================
  // SUBMIT PRACTICE GROUP UPDATE
  // =======================================================

  async function handleSubmit(
    submittedValues: PracticeGroupFormValues
  ): Promise<void> {

    // =====================================================
    // PREVENT DUPLICATE SUBMISSIONS
    // =====================================================

    if (
      submissionLock.current ||
      !hasChanges
    ) {
      return;
    }

    setSubmitError(null);


    // =====================================================
    // VALIDATE FORM
    // =====================================================

    const validation =
      validatePracticeGroupForm(
        submittedValues,
        context,
        "edit"
      );

    if (!validation.success) {
      setSubmitError(
        validation.error
      );

      return;
    }


    // =====================================================
    // BEGIN SUBMISSION
    // =====================================================

    submissionLock.current = true;

    setIsSubmitting(true);

    try {

      // ===================================================
      // NORMALIZE UPDATE INPUT
      // ===================================================

      const input =
        toUpdatePracticeGroupInput(
          group.id,
          submittedValues
        );


      // ===================================================
      // EXECUTE SERVER ACTION
      // ===================================================

      const result =
        await updatePracticeGroup(
          teamId,
          input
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
      // HANDLE SUCCESS
      // ===================================================

      closeDialog();

      router.refresh();

    } catch (error) {
      console.error(
        "Unable to update practice group:",
        error
      );

      setSubmitError(
        "Unable to confirm practice group update. " +
        "Refresh the page before retrying."
      );

    } finally {
      submissionLock.current = false;

      setIsSubmitting(false);
    }
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>

      {/* =================================================
          EDIT GROUP BUTTON
      ================================================= */}

      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        aria-label={`Edit ${group.name}`}
        title={`Edit ${group.name}`}
        className={buttonClassName}
      >
        <Pencil className="h-4 w-4 shrink-0" />

        {!iconOnly && buttonLabel}
      </button>


      {/* =================================================
          EDIT PRACTICE GROUP SLIDE-OVER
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
        onClose={() => {
          setIsOpen(false);
        }}
        className="
          fixed inset-0 m-0
          h-dvh max-h-none
          w-full max-w-none
          overflow-hidden border-0
          bg-transparent p-0
          text-foreground
          backdrop:bg-black/50
          backdrop:backdrop-blur-[2px]
        "
      >

        {/* ===============================================
            SLIDE-OVER PANEL
        =============================================== */}

        <div
          className="
            ml-auto flex h-full
            w-full max-w-3xl
            flex-col overflow-hidden
            border-l border-border
            bg-surface shadow-2xl
          "
        >

          {/* =============================================
              GROUP COLOR ACCENT
          ============================================= */}

          <div
            className="h-1 shrink-0"
            style={{
              backgroundColor: group.color,
            }}
          />


          {/* =============================================
              DIALOG HEADER
          ============================================= */}

          <header
            className="
              flex shrink-0 items-start
              justify-between gap-4
              border-b border-border
              bg-surface px-5 py-5
              sm:px-6
            "
          >

            <div className="flex min-w-0 items-start gap-3">

              <div
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl bg-primary/10
                "
              >
                <Pencil className="h-5 w-5 text-primary" />
              </div>

              <div className="min-w-0">

                <h2
                  id={titleId}
                  className="
                    text-lg font-semibold
                    text-foreground sm:text-xl
                  "
                >
                  Edit practice group
                </h2>

                <p
                  id={descriptionId}
                  className="
                    mt-1 break-words text-sm
                    leading-relaxed text-muted
                  "
                >
                  Update {group.name} for {teamName}.
                </p>


                {/* GROUP STATUS */}

                <div className="mt-3 flex flex-wrap items-center gap-2">

                  <span
                    className={`
                      inline-flex items-center
                      gap-1.5 rounded-full border
                      px-2.5 py-1 text-xs font-medium
                      ${
                        group.isActive
                          ? "border-success/20 bg-success/5 text-success"
                          : "border-border bg-background text-muted"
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

                  {hasChanges && (
                    <span
                      className="
                        rounded-full border
                        border-warning/20
                        bg-warning/5 px-2.5 py-1
                        text-xs font-medium
                        text-warning
                      "
                    >
                      {hasUserChanges
                        ? "Unsaved changes"
                        : "Assignment cleanup pending"}
                    </span>
                  )}
                </div>
              </div>
            </div>


            {/* CLOSE BUTTON */}

            <button
              type="button"
              aria-label="Close edit practice group dialog"
              disabled={isSubmitting}
              onClick={requestClose}
              className="
                flex h-9 w-9 shrink-0
                items-center justify-center
                rounded-lg border border-border
                text-muted transition
                hover:bg-background
                hover:text-foreground
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-primary
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <X className="h-5 w-5" />
            </button>
          </header>


          {/* =============================================
              SCROLLABLE DIALOG CONTENT
          ============================================= */}

          <div
            className="
              min-h-0 flex-1
              overflow-y-auto
              overscroll-contain
              px-5 py-6 sm:px-6
            "
          >

            {isOpen && (
              <div className="space-y-5">

                {/* INACTIVE GROUP NOTICE */}

                {!group.isActive && (
                  <div
                    className="
                      rounded-xl border border-border
                      bg-background p-4
                    "
                  >
                    <p className="text-sm font-medium text-foreground">
                      This practice group is inactive
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      You can update its configuration
                      and membership, but it will remain
                      unavailable for scheduling until
                      it is activated.
                    </p>
                  </div>
                )}


                {/* REUSABLE PRACTICE GROUP FORM */}

                <PracticeGroupForm
                  key={formVersion}

                  mode="edit"

                  values={values}

                  context={context}

                  availablePositions={
                    availablePositions
                  }

                  onChange={handleChange}

                  onSubmit={handleSubmit}

                  onCancel={requestClose}

                  isSubmitting={isSubmitting}

                  submitError={submitError}

                  hasChanges={hasChanges}

                  requiresAssignmentCleanup={
                    editState.requiresAssignmentCleanup
                  }

                  excludedAthleteNames={
                    excludedAthleteNames
                  }

                  excludedAthleteCount={
                    excludedAthleteCount
                  }

                  invalidPositionCount={
                    invalidPositionCount
                  }

                  renderPreview={(preview) => (
                    <PracticeGroupMembershipPreview
                      preview={preview}

                      color={values.color}

                      isActive={group.isActive}

                      initiallyExpanded={true}
                    />
                  )}
                />
              </div>
            )}
          </div>


          {/* =============================================
              DIALOG FOOTER
          ============================================= */}

          <footer
            className="
              shrink-0 border-t
              border-border bg-background
              px-5 py-3 sm:px-6
            "
          >
            <p className="text-xs leading-relaxed text-muted">
              Changes to this practice group apply
              across academic terms. Updating its
              configuration does not change its
              active or inactive status.
            </p>
          </footer>
        </div>
      </dialog>
    </>
  );
}