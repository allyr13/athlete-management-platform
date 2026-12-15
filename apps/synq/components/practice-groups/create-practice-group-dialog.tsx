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
  Layers,
  Plus,
  X,
} from "lucide-react";

import type {
  PracticeGroup,
} from "@repo/supabase/types/practice-groups";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  createPracticeGroup,
} from "../../app/(workspace)/practice-groups/actions";

import {
  createInitialPracticeGroupForm,
  hasPracticeGroupFormChanges,
  toCreatePracticeGroupInput,
  validatePracticeGroupForm,
  type PracticeGroupFormContext,
  type PracticeGroupFormValues,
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

type CreatePracticeGroupDialogProps = {
  teamId: string;

  organizationId: string;

  teamName: string;

  roster: readonly RosterAthlete[];

  availablePositions:
    readonly PracticeGroupSelectablePosition[];

  existingGroups:
    readonly PracticeGroup[];

  defaultColor?: string;

  disabled?: boolean;

  buttonLabel?: string;

  buttonClassName?: string;
};


// =========================================================
// DEFAULT BUTTON STYLES
// =========================================================

const DEFAULT_BUTTON_CLASS_NAME =
  "inline-flex items-center justify-center " +
  "gap-2 rounded-lg bg-primary px-4 py-2.5 " +
  "text-sm font-medium text-primary-foreground " +
  "transition hover:opacity-90 " +
  "disabled:cursor-not-allowed disabled:opacity-50";


// =========================================================
// CREATE PRACTICE GROUP DIALOG
// =========================================================

export function CreatePracticeGroupDialog({
  teamId,

  organizationId,

  teamName,

  roster,

  availablePositions,

  existingGroups,

  defaultColor,

  disabled = false,

  buttonLabel = "Create group",

  buttonClassName = DEFAULT_BUTTON_CLASS_NAME,
}: CreatePracticeGroupDialogProps) {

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
  // FORM STATE
  // =======================================================

  const [
    initialValues,
    setInitialValues,
  ] = useState<PracticeGroupFormValues>(
    () =>
      createInitialPracticeGroupForm(
        existingGroups,
        defaultColor
      )
  );

  const [
    values,
    setValues,
  ] = useState<PracticeGroupFormValues>(
    () =>
      createInitialPracticeGroupForm(
        existingGroups,
        defaultColor
      )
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

  const hasChanges =
    hasPracticeGroupFormChanges(
      initialValues,
      values
    );


  // =======================================================
  // RESET FORM
  // =======================================================

  function resetForm(): void {
    const nextValues =
      createInitialPracticeGroupForm(
        existingGroups,
        defaultColor
      );

    setInitialValues(nextValues);

    setValues(nextValues);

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

    if (hasChanges) {
      const confirmed =
        window.confirm(
          "You have unsaved changes. " +
          "Discard this practice group?"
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
  // SUBMIT CREATE PRACTICE GROUP
  // =======================================================

  async function handleSubmit(
    submittedValues: PracticeGroupFormValues
  ): Promise<void> {

    // =====================================================
    // PREVENT DUPLICATE SUBMISSIONS
    // =====================================================

    if (submissionLock.current) {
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
        "create"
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
      // NORMALIZE INPUT
      // ===================================================

      const input =
        toCreatePracticeGroupInput(
          submittedValues
        );


      // ===================================================
      // EXECUTE SERVER ACTION
      // ===================================================

      const result =
        await createPracticeGroup(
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

      resetForm();

      router.refresh();

    } catch (error) {
      console.error(
        "Unable to create practice group:",
        error
      );

      setSubmitError(
        "Unable to confirm practice group creation. " +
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
          CREATE GROUP BUTTON
      ================================================= */}

      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        className={buttonClassName}
      >
        <Plus className="h-4 w-4 shrink-0" />

        {buttonLabel}
      </button>


      {/* =================================================
          CREATE PRACTICE GROUP SLIDE-OVER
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
                <Layers className="h-5 w-5 text-primary" />
              </div>

              <div className="min-w-0">

                <h2
                  id={titleId}
                  className="
                    text-lg font-semibold
                    text-foreground sm:text-xl
                  "
                >
                  Create practice group
                </h2>

                <p
                  id={descriptionId}
                  className="
                    mt-1 text-sm
                    leading-relaxed text-muted
                  "
                >
                  Configure a new practice group
                  for {teamName}.
                </p>
              </div>
            </div>


            {/* CLOSE BUTTON */}

            <button
              type="button"
              aria-label="Close create practice group dialog"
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
              <PracticeGroupForm
                key={formVersion}

                mode="create"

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

                renderPreview={(preview) => (
                  <PracticeGroupMembershipPreview
                    preview={preview}

                    color={values.color}

                    isActive={true}

                    initiallyExpanded={true}
                  />
                )}
              />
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
              Practice groups are shared across
              academic terms and can be used
              throughout the SynQ scheduling system.
            </p>
          </footer>
        </div>
      </dialog>
    </>
  );
}