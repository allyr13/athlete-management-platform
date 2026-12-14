"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  Pencil,
  X,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Info,
} from "lucide-react";

import { useRouter } from "next/navigation";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  updateRosterAthlete,
} from "../../app/(workspace)/roster/actions";

import {
  athleteInputSchema,
  type AthleteFormValues,
} from "../../lib/athlete-validation";

type EditAthleteDialogProps = {
  athlete: RosterAthlete;
  teamId: string;
  canEditIdentity: boolean;
};

type FormErrors = Partial<
  Record<keyof AthleteFormValues, string>
>;

const inputClassName =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

function getInitialValues(
  athlete: RosterAthlete
): AthleteFormValues {
  return {
    firstName: athlete.firstName,
    lastName: athlete.lastName,
    preferredName: athlete.preferredName ?? "",
    email: athlete.email ?? "",
    jerseyNumber: athlete.jerseyNumber ?? "",
  };
}

export function EditAthleteDialog({
  athlete,
  teamId,
  canEditIdentity,
}: EditAthleteDialogProps) {
  const router = useRouter();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [values, setValues] =
    useState<AthleteFormValues>(
      getInitialValues(athlete)
    );

  const [fieldErrors, setFieldErrors] =
    useState<FormErrors>({});

  const [error, setError] =
    useState<string | null>(null);

  // =======================================================
  // DIALOG MANAGEMENT
  // =======================================================

  function resetForm() {
    setValues(getInitialValues(athlete));
    setFieldErrors({});
    setError(null);
  }

  function openDialog() {
    resetForm();
    dialogRef.current?.showModal();
    setIsOpen(true);
  }

  function closeDialog() {
    if (submittingRef.current) {
      return;
    }

    dialogRef.current?.close();
    setIsOpen(false);
    resetForm();
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  // =======================================================
  // FIELD MANAGEMENT
  // =======================================================

  function updateField(
    field: keyof AthleteFormValues,
    value: string
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    setError(null);
  }

  const initialValues =
    getInitialValues(athlete);

  const hasChanges = (
    Object.keys(values) as
      (keyof AthleteFormValues)[]
  ).some(
    (field) =>
      values[field] !== initialValues[field]
  );

  // =======================================================
  // FORM SUBMISSION
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      !hasChanges
    ) {
      return;
    }

    setError(null);
    setFieldErrors({});

    const validation =
      athleteInputSchema.safeParse(values);

    if (!validation.success) {
      const errors: FormErrors = {};

      for (
        const issue of validation.error.issues
      ) {
        const field =
          issue.path[0] as keyof AthleteFormValues;

        if (!errors[field]) {
          errors[field] = issue.message;
        }
      }

      setFieldErrors(errors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result =
        await updateRosterAthlete(
          teamId,
          {
            teamAthleteId: athlete.id,
            ...validation.data,
          }
        );

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
      setIsOpen(false);

      router.refresh();
    } catch {
      setError(
        "Unable to confirm the athlete update. Refresh the page before retrying."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  // =======================================================
  // FIELD RENDERING
  // =======================================================

  function renderField(
    field: keyof AthleteFormValues,
    label: string,
    options?: {
      required?: boolean;
      disabled?: boolean;
      type?: string;
      maxLength?: number;
      inputMode?: "numeric" | "email" | "text";
      placeholder?: string;
    }
  ) {
    const fieldError = fieldErrors[field];

    return (
      <label className="block space-y-1.5">

        <span className="text-sm font-medium">
          {label}

          {options?.required && (
            <span className="ml-1 text-danger">
              *
            </span>
          )}
        </span>

        <input
          type={options?.type ?? "text"}
          name={field}
          value={values[field]}
          onChange={(event) =>
            updateField(
              field,
              event.target.value
            )
          }
          maxLength={options?.maxLength}
          inputMode={options?.inputMode}
          placeholder={options?.placeholder}
          required={options?.required}
          disabled={
            isSubmitting ||
            options?.disabled
          }
          autoComplete="off"
          aria-invalid={Boolean(fieldError)}
          className={`${inputClassName} ${
            fieldError ? "border-danger" : ""
          }`}
        />

        {fieldError && (
          <span
            role="alert"
            className="block text-xs text-danger"
          >
            {fieldError}
          </span>
        )}

      </label>
    );
  }

  // =======================================================
  // COMPONENT
  // =======================================================

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
      >
        <Pencil className="h-4 w-4" />

        Edit athlete
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Edit athlete"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => setIsOpen(false)}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >
        {/* DIALOG HEADER */}

        <div className="flex items-start gap-3 border-b border-border p-5 sm:p-6">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Pencil className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">
              Edit athlete
            </h2>

            <p className="mt-1 text-sm text-muted">
              Update information for{" "}
              {athlete.displayName}.
            </p>
          </div>

          <button
            type="button"
            onClick={closeDialog}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-muted hover:bg-background disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="space-y-6 p-5 sm:p-6">

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                {error}
              </div>
            )}

            {/* SHARED IDENTITY PERMISSIONS */}

            {!canEditIdentity && (
              <div className="flex items-start gap-2 rounded-lg border border-border bg-background p-3">

                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

                <div>
                  <p className="text-sm font-medium">
                    Shared athlete information
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    You can modify team-specific
                    information, but you do not
                    have permission to modify
                    this athlete's shared
                    personal information.
                  </p>
                </div>

              </div>
            )}

            {/* PERSONAL INFORMATION */}

            <section className="space-y-4">

              <h3 className="text-sm font-semibold">
                Personal information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {renderField(
                  "firstName",
                  "First name",
                  {
                    required: true,
                    maxLength: 100,
                    disabled: !canEditIdentity,
                  }
                )}

                {renderField(
                  "lastName",
                  "Last name",
                  {
                    required: true,
                    maxLength: 100,
                    disabled: !canEditIdentity,
                  }
                )}

              </div>

              {renderField(
                "preferredName",
                "Preferred name",
                {
                  maxLength: 100,
                  disabled: !canEditIdentity,
                  placeholder: "Optional",
                }
              )}

              {renderField(
                "email",
                "Email address",
                {
                  type: "email",
                  maxLength: 254,
                  disabled: !canEditIdentity,
                  placeholder: "Optional",
                }
              )}

            </section>

            {/* TEAM INFORMATION */}

            <section className="space-y-4 border-t border-border pt-5">

              <h3 className="text-sm font-semibold">
                Team information
              </h3>

              {renderField(
                "jerseyNumber",
                "Jersey number",
                {
                  maxLength: 3,
                  inputMode: "numeric",
                  placeholder: "Optional",
                }
              )}

            </section>

            {/* INFORMATION NOTICE */}

            {canEditIdentity && (
              <div className="flex items-start gap-2 rounded-lg bg-background p-3">

                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

                <p className="text-xs leading-relaxed text-muted">
                  Changes to personal information
                  will be reflected across the
                  organization's shared athlete
                  database. Jersey numbers are
                  specific to this team.
                </p>

              </div>
            )}

          </div>

          {/* DIALOG FOOTER */}

          <div className="flex flex-wrap justify-end gap-3 border-t border-border p-5 sm:p-6">

            <button
              type="button"
              onClick={closeDialog}
              disabled={isSubmitting}
              className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isSubmitting || !hasChanges
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Pencil className="h-4 w-4" />
              )}

              {isSubmitting
                ? "Saving changes..."
                : "Save changes"}
            </button>

          </div>
        </form>
      </dialog>
    </>
  );
}