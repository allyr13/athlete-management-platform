"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  Check,
  Loader2,
  X,
} from "lucide-react";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import type {
  AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  setWorkingAcademicTerm,
} from "../../app/(workspace)/academic-terms/working-term-actions";

import {
  hasWorkingAcademicTermChanged,
  workingAcademicTermSchema,
} from "../../lib/working-term-validation";

import {
  AcademicTermStatusBadge,
} from "./academic-term-status-badge";


// =========================================================
// PROPS
// =========================================================

type SelectWorkingTermDialogProps = {
  teamId: string;
  teamName: string;
  currentAcademicTermId: string | null;
  availableTerms: AcademicTerm[];
};


// =========================================================
// COMPONENT
// =========================================================

export function SelectWorkingTermDialog({
  teamId,
  teamName,
  currentAcademicTermId,
  availableTerms,
}: SelectWorkingTermDialogProps) {
  const router = useRouter();

  const titleId = useId();
  const descriptionId = useId();
  const radioName = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [
    selectedTermId,
    setSelectedTermId,
  ] = useState<string | null>(
    currentAcademicTermId
  );

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(null);


  // =======================================================
  // DERIVED STATE
  // =======================================================

  const selectableTerms =
    availableTerms.filter(
      (term) => !term.isArchived
    );

  const selectedTerm =
    selectableTerms.find(
      (term) => term.id === selectedTermId
    ) ?? null;

  const hasChanged =
    hasWorkingAcademicTermChanged(
      currentAcademicTermId,
      selectedTermId
    );

  const isClearing =
    currentAcademicTermId !== null &&
    selectedTermId === null;

  const isChanging =
    currentAcademicTermId !== null &&
    selectedTermId !== null &&
    hasChanged;

  const isValidSelection =
    selectedTermId === null ||
    selectedTerm !== null;

  const canSubmit =
    hasChanged &&
    isValidSelection &&
    !isSubmitting;


  // =======================================================
  // DIALOG MANAGEMENT
  // =======================================================

  function openDialog() {
    setSelectedTermId(
      currentAcademicTermId
    );

    setError(null);

    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (submittingRef.current) {
      return;
    }

    dialogRef.current?.close();

    setError(null);
  }


  // =======================================================
  // SUBMISSION
  // =======================================================

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      !canSubmit
    ) {
      return;
    }

    setError(null);

    const parsed =
      workingAcademicTermSchema.safeParse({
        teamId,
        academicTermId: selectedTermId,
      });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Invalid academic term selection."
      );

      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result =
        await setWorkingAcademicTerm(
          parsed.data.teamId,
          {
            academicTermId:
              parsed.data.academicTermId,
          }
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();

      router.refresh();

    } catch {
      setError(
        "Unable to update the working academic term. Please try again."
      );

    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="
          inline-flex min-h-10 items-center
          justify-center gap-2 rounded-lg
          border border-border bg-surface
          px-4 py-2 text-sm font-medium
          text-foreground transition-colors
          hover:bg-primary-soft
          hover:text-primary
        "
      >
        <CalendarRange className="h-4 w-4" />

        {currentAcademicTermId
          ? "Change term"
          : "Select term"}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          if (submittingRef.current) {
            event.preventDefault();
          }
        }}
        className="
          fixed inset-0 m-auto
          max-h-[90dvh]
          w-[calc(100%-2rem)]
          max-w-lg overflow-y-auto
          rounded-2xl border border-border
          bg-surface p-0 text-foreground
          shadow-xl backdrop:bg-black/50
        "
      >
        <form onSubmit={handleSubmit}>

          {/* HEADER */}

          <div
            className="
              flex items-start justify-between
              gap-4 border-b border-border p-5
            "
          >
            <div className="min-w-0">
              <h2
                id={titleId}
                className="
                  text-lg font-semibold
                  tracking-tight
                "
              >
                Select Working Academic Term
              </h2>

              <p
                id={descriptionId}
                className="mt-1 text-sm text-muted"
              >
                Choose the academic term that{" "}
                {teamName} will use for scheduling.
              </p>
            </div>

            <button
              type="button"
              aria-label="Close dialog"
              onClick={closeDialog}
              disabled={isSubmitting}
              className="
                rounded-lg p-2 text-muted
                hover:bg-background
                hover:text-foreground
                disabled:opacity-50
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>


          {/* BODY */}

          <div className="space-y-4 p-5">

            <div
              className="
                rounded-lg border border-border
                bg-background p-3
                text-sm text-muted
              "
            >
              Your selection is shared with
              authorized staff members of this
              team.
            </div>

            <fieldset
              disabled={isSubmitting}
              className="space-y-2"
            >
              <legend
                className="
                  mb-3 text-sm font-medium
                  text-foreground
                "
              >
                Available academic terms
              </legend>

              {selectableTerms.length === 0 && (
                <div
                  className="
                    rounded-lg border border-dashed
                    border-border p-5 text-center
                  "
                >
                  <CalendarDays
                    className="
                      mx-auto mb-2 h-7 w-7
                      text-muted
                    "
                  />

                  <p
                    className="
                      text-sm font-medium
                      text-foreground
                    "
                  >
                    No available academic terms
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    An organization administrator
                    must create or restore an
                    academic term.
                  </p>
                </div>
              )}

              {selectableTerms.map((term) => {
                const isSelected =
                  selectedTermId === term.id;

                const isCurrent =
                  currentAcademicTermId ===
                  term.id;

                return (
                  <label
                    key={term.id}
                    className={`
                      flex cursor-pointer
                      items-center gap-3
                      rounded-xl border p-3
                      transition-colors
                      ${
                        isSelected
                          ? "border-primary bg-primary-soft"
                          : "border-border hover:bg-background"
                      }
                    `}
                  >
                    <input
                      type="radio"
                      name={radioName}
                      value={term.id}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedTermId(term.id);
                        setError(null);
                      }}
                      className="h-4 w-4 accent-primary"
                    />

                    <div className="min-w-0 flex-1">

                      <div
                        className="
                          flex flex-wrap items-center
                          gap-2
                        "
                      >
                        <span
                          className="
                            text-sm font-medium
                            text-foreground
                          "
                        >
                          {term.name}
                        </span>

                        {isCurrent && (
                          <span
                            className="
                              inline-flex items-center
                              gap-1 text-xs text-primary
                            "
                          >
                            <Check className="h-3 w-3" />
                            Working term
                          </span>
                        )}
                      </div>

                      <p
                        className="
                          mt-1 text-xs text-muted
                        "
                      >
                        {formatAcademicTermDate(
                          term.startDate
                        )}

                        {" – "}

                        {formatAcademicTermDate(
                          term.endDate
                        )}
                      </p>
                    </div>

                    <AcademicTermStatusBadge
                      status={term.status}
                    />
                  </label>
                );
              })}


              {/* CLEAR SELECTION OPTION */}

              <label
                className={`
                  flex cursor-pointer
                  items-center gap-3
                  rounded-xl border p-3
                  transition-colors
                  ${
                    selectedTermId === null
                      ? "border-primary bg-primary-soft"
                      : "border-border hover:bg-background"
                  }
                `}
              >
                <input
                  type="radio"
                  name={radioName}
                  checked={selectedTermId === null}
                  onChange={() => {
                    setSelectedTermId(null);
                    setError(null);
                  }}
                  className="h-4 w-4 accent-primary"
                />

                <div className="min-w-0 flex-1">
                  <p
                    className="
                      text-sm font-medium
                      text-foreground
                    "
                  >
                    No working term
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    Clear the team's current
                    academic term selection.
                  </p>
                </div>
              </label>
            </fieldset>


            {/* CHANGE WARNING */}

            {(isChanging || isClearing) && (
              <div
                className="
                  flex items-start gap-2
                  rounded-lg border border-warning/30
                  bg-warning/10 p-3
                  text-sm text-warning
                "
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                />

                <p>
                  {isClearing
                    ? "Clearing the working term will require staff to select another term before managing term-specific schedules."
                    : "Changing the working term changes the scheduling context for all authorized staff on this team."}

                  {" "}

                  Existing scheduling records
                  will not be deleted.
                </p>
              </div>
            )}


            {/* ERROR */}

            {error && (
              <div
                role="alert"
                className="
                  flex items-start gap-2
                  rounded-lg border border-danger/30
                  bg-danger/10 p-3
                  text-sm text-danger
                "
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                />

                <span>{error}</span>
              </div>
            )}
          </div>


          {/* FOOTER */}

          <div
            className="
              flex flex-wrap items-center
              justify-end gap-2
              border-t border-border p-5
            "
          >
            <button
              type="button"
              onClick={closeDialog}
              disabled={isSubmitting}
              className="
                rounded-lg border border-border
                px-4 py-2 text-sm font-medium
                hover:bg-background
                disabled:opacity-50
              "
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              className="
                inline-flex items-center
                justify-center gap-2
                rounded-lg bg-primary
                px-4 py-2 text-sm font-medium
                text-primary-foreground
                transition-colors
                hover:bg-primary-hover
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {isSubmitting && (
                <Loader2
                  className="h-4 w-4 animate-spin"
                />
              )}

              {isSubmitting
                ? "Saving..."
                : isClearing
                  ? "Clear selection"
                  : "Save selection"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}