"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  UserPlus,
  X,
  Loader2,
  AlertCircle,
  Info,
} from "lucide-react";

import {
  useRouter,
} from "next/navigation";

import {
  createRosterAthlete,
} from "../../app/(workspace)/roster/actions";

import {
  athleteInputSchema,
  EMPTY_ATHLETE_FORM,
  type AthleteFormValues,
} from "../../lib/athlete-validation";

type AddAthleteDialogProps = {
  teamId: string;
  teamName: string;
  triggerLabel?: string;
};

type FormErrors = Partial<
  Record<keyof AthleteFormValues, string>
>;

const inputClassName =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

export function AddAthleteDialog({
  teamId,
  teamName,
  triggerLabel = "Add athlete",
}: AddAthleteDialogProps) {

  const router = useRouter();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [values, setValues] =
    useState<AthleteFormValues>({
      ...EMPTY_ATHLETE_FORM,
    });

  const [fieldErrors, setFieldErrors] =
    useState<FormErrors>({});

  const [error, setError] =
    useState<string | null>(null);


  // =======================================================
  // DIALOG MANAGEMENT
  // =======================================================

  function resetForm() {
    setValues({
      ...EMPTY_ATHLETE_FORM,
    });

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


  // =======================================================
  // FORM SUBMISSION
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (submittingRef.current) {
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
        await createRosterAthlete(
          teamId,
          validation.data
        );

      if (!result.success) {

        setError(result.error);

        return;
      }

      dialogRef.current?.close();

      setIsOpen(false);

      resetForm();

      router.refresh();

    } catch {

      setError(
        "Unable to confirm athlete creation. Refresh the roster before retrying."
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
    placeholder: string,
    options?: {
      required?: boolean;
      type?: string;
      maxLength?: number;
      inputMode?: "numeric" | "email" | "text";
      autoComplete?: string;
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
          placeholder={placeholder}
          maxLength={options?.maxLength}
          inputMode={options?.inputMode}
          autoComplete={options?.autoComplete}
          required={options?.required}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldError)}
          className={`${inputClassName} ${
            fieldError
              ? "border-danger"
              : ""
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

      {/* OPEN DIALOG BUTTON */}

      <button
        type="button"
        onClick={openDialog}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
      >

        <UserPlus className="h-4 w-4" />

        {triggerLabel}

      </button>


      {/* ADD ATHLETE DIALOG */}

      <dialog
        ref={dialogRef}
        aria-label="Add athlete"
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

            <UserPlus className="h-5 w-5" />

          </div>

          <div className="min-w-0 flex-1">

            <h2 className="text-lg font-semibold">
              Add athlete
            </h2>

            <p className="mt-1 text-sm text-muted">

              Add a new athlete to {teamName}.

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


        {/* ATHLETE FORM */}

        <form
          onSubmit={handleSubmit}
          noValidate
        >

          <div className="space-y-6 p-5 sm:p-6">

            {/* ERROR MESSAGE */}

            {error && (

              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              >

                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                {error}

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
                  "First name",
                  {
                    required: true,
                    maxLength: 100,
                    autoComplete: "off",
                  }
                )}

                {renderField(
                  "lastName",
                  "Last name",
                  "Last name",
                  {
                    required: true,
                    maxLength: 100,
                    autoComplete: "off",
                  }
                )}

              </div>

              {renderField(
                "preferredName",
                "Preferred name",
                "Optional",
                {
                  maxLength: 100,
                  autoComplete: "off",
                }
              )}

              {renderField(
                "email",
                "Email address",
                "athlete@example.com",
                {
                  type: "email",
                  maxLength: 254,
                  autoComplete: "off",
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
                "Optional",
                {
                  maxLength: 3,
                  inputMode: "numeric",
                  autoComplete: "off",
                }
              )}

              <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-3">

                <span className="text-sm font-medium">

                  Initial roster status

                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">

                  <span className="h-1.5 w-1.5 rounded-full bg-current" />

                  Active

                </span>

              </div>

            </section>


            {/* INFORMATION NOTICE */}

            <div className="flex items-start gap-2 rounded-lg bg-background p-3">

              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

              <p className="text-xs leading-relaxed text-muted">

                Athletes do not need a SynQ account.
                Adding an athlete will not send
                an email invitation.

              </p>

            </div>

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
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >

              {isSubmitting ? (

                <Loader2 className="h-4 w-4 animate-spin" />

              ) : (

                <UserPlus className="h-4 w-4" />

              )}

              {isSubmitting
                ? "Adding athlete..."
                : "Add athlete"}

            </button>

          </div>

        </form>

      </dialog>

    </>

  );
}