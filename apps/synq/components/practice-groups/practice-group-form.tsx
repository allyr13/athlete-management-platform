"use client";

import {
  useId,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Layers,
  Loader2,
  Search,
  Users,
  UserRoundCheck,
} from "lucide-react";

import {
  PRACTICE_GROUP_COLORS,
  type PracticeGroupMembershipType,
} from "@repo/supabase/types/practice-groups";

import {
  type PracticeGroupFormValues,
  type PracticeGroupFormContext,
  type PracticeGroupFormMode,
  type PracticeGroupFormPreview,
  getPracticeGroupFormRoster,
  getPracticeGroupFormPreview,
  updatePracticeGroupName,
  updatePracticeGroupDescription,
  updatePracticeGroupMembershipType,
  updatePracticeGroupColor,
  updatePracticeGroupSortOrder,
  togglePracticeGroupPosition,
  selectAllPracticeGroupPositions,
  clearPracticeGroupPositions,
  togglePracticeGroupAthlete,
  selectAllPracticeGroupAthletes,
  selectPracticeGroupAthletes,
  deselectPracticeGroupAthletes,
  clearPracticeGroupAthletes,
  validatePracticeGroupForm,
} from "../../lib/practice-group-form";

import {
  PRACTICE_GROUP_NAME_MAX_LENGTH,
  PRACTICE_GROUP_DESCRIPTION_MAX_LENGTH,
  PRACTICE_GROUP_MAX_SORT_ORDER,
} from "../../lib/practice-group-validation";


// =========================================================
// COMPONENT TYPES
// =========================================================

export type PracticeGroupSelectablePosition = {
  id: string;

  name: string;

  abbreviation: string;
};

type PracticeGroupFormProps = {
  mode: PracticeGroupFormMode;

  values: PracticeGroupFormValues;

  context: PracticeGroupFormContext;

  availablePositions:
    readonly PracticeGroupSelectablePosition[];

  onChange: (
    values: PracticeGroupFormValues
  ) => void;

  onSubmit: (
    values: PracticeGroupFormValues
  ) => void | Promise<void>;

  onCancel: () => void;

  isSubmitting?: boolean;

  submitError?: string | null;

  requiresAssignmentCleanup?: boolean;

  excludedAthleteNames?: readonly string[];

  excludedAthleteCount?: number;

  invalidPositionCount?: number;

  hasChanges?: boolean;

  renderPreview?: (
    preview: PracticeGroupFormPreview
  ) => ReactNode;
};


// =========================================================
// MEMBERSHIP OPTIONS
// =========================================================

const MEMBERSHIP_OPTIONS = [
  {
    value: "all_roster",

    label: "Full roster",

    description:
      "Automatically include all current roster athletes.",

    icon: Users,
  },

  {
    value: "position_based",

    label: "Position based",

    description:
      "Automatically include athletes matching selected positions.",

    icon: Layers,
  },

  {
    value: "manual",

    label: "Manual selection",

    description:
      "Individually select athletes for this group.",

    icon: UserRoundCheck,
  },
] as const;


// =========================================================
// SHARED STYLES
// =========================================================

const INPUT_CLASS_NAME =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2.5 text-sm " +
  "text-foreground outline-none transition " +
  "placeholder:text-muted " +
  "focus:border-primary focus:ring-2 " +
  "focus:ring-primary/20 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const SECONDARY_BUTTON_CLASS_NAME =
  "inline-flex items-center justify-center " +
  "rounded-lg border border-border bg-surface " +
  "px-3 py-2 text-sm font-medium " +
  "text-foreground transition " +
  "hover:bg-background " +
  "disabled:cursor-not-allowed disabled:opacity-50";


// =========================================================
// PRACTICE GROUP FORM
// =========================================================

export function PracticeGroupForm({
  mode,

  values,

  context,

  availablePositions,

  onChange,

  onSubmit,

  onCancel,

  isSubmitting = false,

  submitError = null,

  requiresAssignmentCleanup = false,

  excludedAthleteNames = [],

  excludedAthleteCount = 0,

  invalidPositionCount = 0,

  hasChanges = true,

  renderPreview,
}: PracticeGroupFormProps) {

  // =======================================================
  // UNIQUE FORM IDS
  // =======================================================

  const formId = useId();

  const nameId = `${formId}-name`;

  const descriptionId = `${formId}-description`;

  const sortOrderId = `${formId}-sort-order`;

  const colorId = `${formId}-color`;

  const searchId = `${formId}-search`;

  const positionFilterId =
    `${formId}-position-filter`;


  // =======================================================
  // LOCAL STATE
  // =======================================================

  const [search, setSearch] =
    useState("");

  const [positionFilter, setPositionFilter] =
    useState("all");

  const [selectedOnly, setSelectedOnly] =
    useState(false);

  const [validationError, setValidationError] =
    useState<string | null>(null);

  const [
    cleanupAcknowledged,
    setCleanupAcknowledged,
  ] = useState(false);


  // =======================================================
  // CURRENT ROSTER
  // =======================================================

  const currentRoster = useMemo(
    () =>
      getPracticeGroupFormRoster(
        context
      ),

    [context]
  );


  // =======================================================
  // SELECTED IDS
  // =======================================================

  const selectedPositionIds = useMemo(
    () =>
      new Set(
        values.positionIds.map(
          (id) => id.toLowerCase()
        )
      ),

    [values.positionIds]
  );

  const selectedAthleteIds = useMemo(
    () =>
      new Set(
        values.teamAthleteIds.map(
          (id) => id.toLowerCase()
        )
      ),

    [values.teamAthleteIds]
  );


  // =======================================================
  // FILTERED ATHLETES
  // =======================================================

  const filteredAthletes = useMemo(() => {
    const normalizedSearch =
      search.trim().toLowerCase();

    return currentRoster.filter(
      (athlete) => {

        // =================================================
        // SELECTED-ONLY FILTER
        // =================================================

        if (
          selectedOnly &&
          !selectedAthleteIds.has(
            athlete.id.toLowerCase()
          )
        ) {
          return false;
        }


        // =================================================
        // POSITION FILTER
        // =================================================

        if (
          positionFilter !== "all" &&
          !athlete.positions.some(
            (position) =>
              position.positionId ===
              positionFilter
          )
        ) {
          return false;
        }


        // =================================================
        // SEARCH FILTER
        // =================================================

        if (!normalizedSearch) {
          return true;
        }

        const searchableText = [
          athlete.displayName,

          athlete.firstName,

          athlete.lastName,

          athlete.preferredName ?? "",

          athlete.jerseyNumber ?? "",

          ...athlete.positions.map(
            (position) =>
              `${position.name} ${position.abbreviation}`
          ),
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          normalizedSearch
        );
      }
    );

  }, [
    currentRoster,

    search,

    positionFilter,

    selectedOnly,

    selectedAthleteIds,
  ]);


  // =======================================================
  // FILTERED ATHLETE IDS
  // =======================================================

  const filteredAthleteIds =
    filteredAthletes.map(
      (athlete) => athlete.id
    );

  const selectedFilteredAthleteCount =
    filteredAthletes.filter(
      (athlete) =>
        selectedAthleteIds.has(
          athlete.id.toLowerCase()
        )
    ).length;


  // =======================================================
  // LIVE MEMBERSHIP PREVIEW
  // =======================================================

  const preview = useMemo(
    () =>
      getPracticeGroupFormPreview(
        values,
        context
      ),

    [
      values,
      context,
    ]
  );


  // =======================================================
  // UPDATE FORM
  // =======================================================

  function handleChange(
    nextValues: PracticeGroupFormValues
  ): void {
    setValidationError(null);

    onChange(nextValues);
  }


  // =======================================================
  // CHANGE MEMBERSHIP TYPE
  // =======================================================

  function handleMembershipTypeChange(
    membershipType: PracticeGroupMembershipType
  ): void {
    if (
      values.membershipType ===
      membershipType
    ) {
      return;
    }

    setSearch("");

    setPositionFilter("all");

    setSelectedOnly(false);

    handleChange(
      updatePracticeGroupMembershipType(
        values,
        membershipType
      )
    );
  }


  // =======================================================
  // SUBMIT FORM
  // =======================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (
      isSubmitting ||
      (mode === "edit" && !hasChanges)
    ) {
      return;
    }

    setValidationError(null);

    if (
      requiresAssignmentCleanup &&
      !cleanupAcknowledged
    ) {
      setValidationError(
        "Confirm the removal of unavailable assignments before saving."
      );

      return;
    }

    const validation =
      validatePracticeGroupForm(
        values,
        context,
        mode
      );

    if (!validation.success) {
      setValidationError(
        validation.error
      );

      return;
    }

    try {
      await onSubmit(values);
    } catch (error) {
      console.error(
        "Practice group form submission failed:",
        error
      );

      setValidationError(
        "Unable to confirm the operation. Refresh the page before retrying."
      );
    }
  }


  // =======================================================
  // SUBMISSION STATE
  // =======================================================

  const submitDisabled =
    isSubmitting ||
    (
      mode === "edit" &&
      !hasChanges
    ) ||
    (
      requiresAssignmentCleanup &&
      !cleanupAcknowledged
    );

  const displayedError =
    validationError ?? submitError;


  // =======================================================
  // RENDER FORM
  // =======================================================

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
      noValidate
    >

      {/* =================================================
          HISTORICAL ASSIGNMENT WARNING
      ================================================= */}

      {requiresAssignmentCleanup && (
        <section
          className="
            rounded-xl border border-warning/30
            bg-warning/5 p-4
          "
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="
                mt-0.5 h-5 w-5 shrink-0
                text-warning
              "
            />

            <div className="min-w-0 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Unavailable assignments detected
                </h3>

                <p className="mt-1 text-sm text-muted">
                  Some stored assignments are no
                  longer eligible for this group.
                  Saving will remove those assignments.
                  Canceling will preserve the existing
                  database configuration.
                </p>
              </div>

              {excludedAthleteCount > 0 && (
                <div className="text-sm text-muted">
                  {excludedAthleteCount} unavailable{" "}
                  {excludedAthleteCount === 1
                    ? "athlete"
                    : "athletes"}
                </div>
              )}

              {excludedAthleteNames.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                  {excludedAthleteNames.map(
                    (name, index) => (
                      <li key={`${name}-${index}`}>
                        {name}
                      </li>
                    )
                  )}
                </ul>
              )}

              {invalidPositionCount > 0 && (
                <p className="text-sm text-muted">
                  {invalidPositionCount} unavailable{" "}
                  {invalidPositionCount === 1
                    ? "position"
                    : "positions"}
                </p>
              )}

              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={cleanupAcknowledged}
                  disabled={isSubmitting}
                  onChange={(event) =>
                    setCleanupAcknowledged(
                      event.target.checked
                    )
                  }
                  className="
                    mt-1 h-4 w-4 shrink-0
                    accent-primary
                  "
                />

                <span className="text-sm text-foreground">
                  I understand that saving will remove
                  unavailable assignments.
                </span>
              </label>
            </div>
          </div>
        </section>
      )}


      {/* =================================================
          FORM FIELDS
      ================================================= */}

      <fieldset
        disabled={isSubmitting}
        className="min-w-0 space-y-6"
      >

        {/* ===============================================
            GENERAL INFORMATION
        =============================================== */}

        <section className="space-y-4">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              General information
            </h3>

            <p className="mt-1 text-sm text-muted">
              Define how this practice group appears
              throughout SynQ.
            </p>
          </div>


          {/* GROUP NAME */}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={nameId}
                className="text-sm font-medium text-foreground"
              >
                Group name
                <span className="ml-1 text-danger">
                  *
                </span>
              </label>

              <span className="text-xs text-muted">
                {values.name.length}/
                {PRACTICE_GROUP_NAME_MAX_LENGTH}
              </span>
            </div>

            <input
              id={nameId}
              type="text"
              required
              maxLength={
                PRACTICE_GROUP_NAME_MAX_LENGTH
              }
              value={values.name}
              onChange={(event) =>
                handleChange(
                  updatePracticeGroupName(
                    values,
                    event.target.value
                  )
                )
              }
              placeholder="e.g. Middle infield"
              className={INPUT_CLASS_NAME}
            />
          </div>


          {/* DESCRIPTION */}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={descriptionId}
                className="text-sm font-medium text-foreground"
              >
                Description

                <span className="ml-2 font-normal text-muted">
                  Optional
                </span>
              </label>

              <span className="text-xs text-muted">
                {values.description.length}/
                {PRACTICE_GROUP_DESCRIPTION_MAX_LENGTH}
              </span>
            </div>

            <textarea
              id={descriptionId}
              rows={3}
              maxLength={
                PRACTICE_GROUP_DESCRIPTION_MAX_LENGTH
              }
              value={values.description}
              onChange={(event) =>
                handleChange(
                  updatePracticeGroupDescription(
                    values,
                    event.target.value
                  )
                )
              }
              placeholder="Describe the purpose of this group."
              className={`${INPUT_CLASS_NAME} resize-y`}
            />
          </div>


          {/* SORT ORDER */}

          <div className="space-y-2">
            <label
              htmlFor={sortOrderId}
              className="text-sm font-medium text-foreground"
            >
              Display order
            </label>

            <input
              id={sortOrderId}
              type="number"
              min={0}
              max={PRACTICE_GROUP_MAX_SORT_ORDER}
              step={1}
              value={
                Number.isFinite(values.sortOrder)
                  ? values.sortOrder
                  : ""
              }
              onChange={(event) =>
                handleChange(
                  updatePracticeGroupSortOrder(
                    values,
                    event.target.valueAsNumber
                  )
                )
              }
              className={`${INPUT_CLASS_NAME} max-w-40`}
            />

            <p className="text-xs text-muted">
              Groups with lower display orders
              appear first.
            </p>
          </div>
        </section>


        {/* ===============================================
            GROUP COLOR
        =============================================== */}

        <section className="space-y-3 border-t border-border pt-6">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Group color
            </h3>

            <p className="mt-1 text-sm text-muted">
              Identify this group in schedules
              and membership views.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {PRACTICE_GROUP_COLORS.map(
              (color) => {
                const isSelected =
                  values.color.toUpperCase() ===
                  color.value.toUpperCase();

                return (
                  <button
                    key={color.value}
                    type="button"
                    title={color.label}
                    aria-label={`Select ${color.label}`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      handleChange(
                        updatePracticeGroupColor(
                          values,
                          color.value
                        )
                      )
                    }
                    style={{
                      backgroundColor: color.value,
                    }}
                    className={`
                      flex h-9 w-9 items-center
                      justify-center rounded-full
                      border border-black/10
                      transition hover:scale-105
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-primary
                      focus-visible:ring-offset-2
                      ${
                        isSelected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                          : ""
                      }
                    `}
                  >
                    {isSelected && (
                      <Check className="h-4 w-4 text-white drop-shadow" />
                    )}
                  </button>
                );
              }
            )}
          </div>


          {/* CUSTOM COLOR */}

          <div className="flex flex-wrap items-center gap-3">
            <input
              id={colorId}
              type="color"
              aria-label="Custom group color"
              value={
                /^#[0-9A-Fa-f]{6}$/.test(
                  values.color
                )
                  ? values.color
                  : "#17452E"
              }
              onChange={(event) =>
                handleChange(
                  updatePracticeGroupColor(
                    values,
                    event.target.value
                  )
                )
              }
              className="
                h-10 w-12 cursor-pointer
                rounded-lg border border-border
                bg-surface p-1
              "
            />

            <div>
              <label
                htmlFor={colorId}
                className="text-sm font-medium text-foreground"
              >
                Custom color
              </label>

              <p className="font-mono text-xs text-muted">
                {values.color.toUpperCase()}
              </p>
            </div>
          </div>
        </section>


        {/* ===============================================
            MEMBERSHIP TYPE
        =============================================== */}

        <section className="space-y-4 border-t border-border pt-6">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Membership type
            </h3>

            <p className="mt-1 text-sm text-muted">
              Determine how athletes are assigned
              to this practice group.
            </p>
          </div>

          <div
            role="group"
            aria-label="Membership type"
            className="grid gap-3 sm:grid-cols-3"
          >
            {MEMBERSHIP_OPTIONS.map(
              (option) => {
                const Icon = option.icon;

                const isSelected =
                  values.membershipType ===
                  option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      handleMembershipTypeChange(
                        option.value
                      )
                    }
                    className={`
                      relative flex min-w-0 flex-col
                      items-start gap-3 rounded-xl
                      border p-4 text-left transition
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-primary
                      ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-surface hover:bg-background"
                      }
                    `}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <Icon
                        className={`
                          h-5 w-5
                          ${
                            isSelected
                              ? "text-primary"
                              : "text-muted"
                          }
                        `}
                      />

                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {option.label}
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              }
            )}
          </div>

          <p className="text-xs text-muted">
            Changing membership types clears
            previously selected assignments.
          </p>
        </section>


        {/* ===============================================
            FULL ROSTER MEMBERSHIP
        =============================================== */}

        {values.membershipType === "all_roster" && (
          <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Automatic full roster membership
                </h4>

                <p className="mt-1 text-sm text-muted">
                  All {currentRoster.length} current
                  roster athletes will belong to this
                  group. Membership automatically
                  updates as the roster changes.
                </p>
              </div>
            </div>
          </section>
        )}


        {/* ===============================================
            POSITION-BASED MEMBERSHIP
        =============================================== */}

        {values.membershipType === "position_based" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Select positions
                </h4>

                <p className="mt-1 text-xs text-muted">
                  {selectedPositionIds.size} selected
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={
                    availablePositions.length === 0
                  }
                  onClick={() =>
                    handleChange(
                      selectAllPracticeGroupPositions(
                        values,
                        context
                      )
                    )
                  }
                  className={SECONDARY_BUTTON_CLASS_NAME}
                >
                  Select all
                </button>

                <button
                  type="button"
                  disabled={
                    selectedPositionIds.size === 0
                  }
                  onClick={() =>
                    handleChange(
                      clearPracticeGroupPositions(
                        values
                      )
                    )
                  }
                  className={SECONDARY_BUTTON_CLASS_NAME}
                >
                  Clear
                </button>
              </div>
            </div>

            {availablePositions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center">
                <Layers className="mx-auto h-6 w-6 text-muted" />

                <p className="mt-2 text-sm font-medium text-foreground">
                  No available positions
                </p>

                <p className="mt-1 text-xs text-muted">
                  No positions are configured
                  for this sport.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {availablePositions.map(
                  (position) => {
                    const isSelected =
                      selectedPositionIds.has(
                        position.id.toLowerCase()
                      );

                    const matchingAthleteCount =
                      currentRoster.filter(
                        (athlete) =>
                          athlete.positions.some(
                            (item) =>
                              item.positionId ===
                              position.id
                          )
                      ).length;

                    return (
                      <button
                        key={position.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          handleChange(
                            togglePracticeGroupPosition(
                              values,
                              position.id,
                              context
                            )
                          )
                        }
                        className={`
                          min-w-0 rounded-lg border
                          p-3 text-left transition
                          ${
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border bg-surface hover:bg-background"
                          }
                        `}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {position.abbreviation}
                          </span>

                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                          )}
                        </div>

                        <p className="mt-1 truncate text-xs text-muted">
                          {position.name}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {matchingAthleteCount}{" "}
                          {matchingAthleteCount === 1
                            ? "athlete"
                            : "athletes"}
                        </p>
                      </button>
                    );
                  }
                )}
              </div>
            )}

            <p className="text-xs text-muted">
              Athletes matching any selected position
              are included, whether that position
              is primary or secondary. Each athlete
              is counted only once.
            </p>
          </section>
        )}


        {/* ===============================================
            MANUAL MEMBERSHIP
        =============================================== */}

        {values.membershipType === "manual" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Select athletes
                </h4>

                <p className="mt-1 text-xs text-muted">
                  {selectedAthleteIds.size} of{" "}
                  {currentRoster.length} selected
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={
                    currentRoster.length === 0
                  }
                  onClick={() =>
                    handleChange(
                      selectAllPracticeGroupAthletes(
                        values,
                        context
                      )
                    )
                  }
                  className={SECONDARY_BUTTON_CLASS_NAME}
                >
                  Select all
                </button>

                <button
                  type="button"
                  disabled={
                    selectedAthleteIds.size === 0
                  }
                  onClick={() =>
                    handleChange(
                      clearPracticeGroupAthletes(
                        values
                      )
                    )
                  }
                  className={SECONDARY_BUTTON_CLASS_NAME}
                >
                  Clear
                </button>
              </div>
            </div>


            {/* ATHLETE FILTERS */}

            <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
              <div className="relative">
                <Search
                  className="
                    pointer-events-none absolute
                    left-3 top-1/2 h-4 w-4
                    -translate-y-1/2 text-muted
                  "
                />

                <input
                  id={searchId}
                  type="search"
                  aria-label="Search athletes"
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search athletes..."
                  className={`${INPUT_CLASS_NAME} pl-9`}
                />
              </div>

              <select
                id={positionFilterId}
                aria-label="Filter athletes by position"
                value={positionFilter}
                onChange={(event) =>
                  setPositionFilter(
                    event.target.value
                  )
                }
                className={INPUT_CLASS_NAME}
              >
                <option value="all">
                  All positions
                </option>

                {availablePositions.map(
                  (position) => (
                    <option
                      key={position.id}
                      value={position.id}
                    >
                      {position.abbreviation}
                      {" — "}
                      {position.name}
                    </option>
                  )
                )}
              </select>
            </div>


            {/* SELECTED ONLY */}

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selectedOnly}
                onChange={(event) =>
                  setSelectedOnly(
                    event.target.checked
                  )
                }
                className="h-4 w-4 accent-primary"
              />

              <span className="text-sm text-muted">
                Show selected athletes only
              </span>
            </label>


            {/* FILTERED BULK ACTIONS */}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted">
                Showing {filteredAthletes.length} of{" "}
                {currentRoster.length} athletes
              </span>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={
                    filteredAthletes.length === 0 ||
                    selectedFilteredAthleteCount ===
                      filteredAthletes.length
                  }
                  onClick={() =>
                    handleChange(
                      selectPracticeGroupAthletes(
                        values,
                        filteredAthleteIds,
                        context
                      )
                    )
                  }
                  className="
                    text-xs font-medium text-primary
                    hover:underline disabled:opacity-40
                  "
                >
                  Select shown
                </button>

                <button
                  type="button"
                  disabled={
                    selectedFilteredAthleteCount === 0
                  }
                  onClick={() =>
                    handleChange(
                      deselectPracticeGroupAthletes(
                        values,
                        filteredAthleteIds
                      )
                    )
                  }
                  className="
                    text-xs font-medium text-muted
                    hover:underline disabled:opacity-40
                  "
                >
                  Deselect shown
                </button>
              </div>
            </div>


            {/* ATHLETE DIRECTORY */}

            <div className="max-h-80 overflow-y-auto rounded-xl border border-border">
              {filteredAthletes.length === 0 ? (
                <div className="p-8 text-center">
                  <Users className="mx-auto h-7 w-7 text-muted" />

                  <p className="mt-3 text-sm font-medium text-foreground">
                    No athletes found
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {currentRoster.length === 0
                      ? "Add athletes to the team roster first."
                      : "Try adjusting your search or filters."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredAthletes.map(
                    (athlete) => {
                      const isSelected =
                        selectedAthleteIds.has(
                          athlete.id.toLowerCase()
                        );

                      const positionLabel =
                        athlete.positions
                          .map(
                            (position) =>
                              position.abbreviation
                          )
                          .join(" · ");

                      return (
                        <label
                          key={athlete.id}
                          className={`
                            flex cursor-pointer
                            items-center gap-3 p-3
                            transition
                            ${
                              isSelected
                                ? "bg-primary/5"
                                : "bg-surface hover:bg-background"
                            }
                          `}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              handleChange(
                                togglePracticeGroupAthlete(
                                  values,
                                  athlete.id,
                                  context
                                )
                              )
                            }
                            className="
                              h-4 w-4 shrink-0
                              accent-primary
                            "
                          />

                          <div className="
                            flex h-10 w-10 shrink-0
                            items-center justify-center
                            rounded-lg bg-background
                            text-sm font-semibold
                            text-foreground
                          ">
                            {athlete.jerseyNumber !== null
                              ? `#${athlete.jerseyNumber}`
                              : (
                                athlete.firstName.charAt(0) +
                                athlete.lastName.charAt(0)
                              ).toUpperCase()}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {athlete.displayName}
                            </p>

                            <p className="truncate text-xs text-muted">
                              {positionLabel ||
                                "No positions assigned"}
                            </p>
                          </div>

                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                          )}
                        </label>
                      );
                    }
                  )}
                </div>
              )}
            </div>

            <p className="text-xs text-muted">
              Manual groups include only explicitly
              selected athletes. Future roster
              additions are not automatically included.
            </p>
          </section>
        )}
      </fieldset>


      {/* =================================================
          LIVE MEMBERSHIP PREVIEW
      ================================================= */}

      <section className="border-t border-border pt-6">
        {renderPreview ? (
          renderPreview(preview)
        ) : (
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Membership preview
                </h3>

                <p className="mt-1 text-xs text-muted">
                  Based on the current roster
                </p>
              </div>

              <Users className="h-5 w-5 text-muted" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-muted">
                  Members
                </p>

                <p className="mt-1 text-2xl font-semibold text-foreground">
                  {preview.athleteCount}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Roster
                </p>

                <p className="mt-1 text-2xl font-semibold text-foreground">
                  {preview.totalCurrentAthletes}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Coverage
                </p>

                <p className="mt-1 text-2xl font-semibold text-foreground">
                  {preview.coveragePercentage}%
                </p>
              </div>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{
                  width: `${preview.coveragePercentage}%`,
                }}
              />
            </div>

            {preview.isEmpty && (
              <p className="mt-3 text-xs text-warning">
                This group currently has no members
                and cannot be used for scheduling.
              </p>
            )}
          </div>
        )}
      </section>


      {/* =================================================
          FORM ERROR
      ================================================= */}

      {displayedError && (
        <div
          role="alert"
          className="
            flex items-start gap-3 rounded-lg
            border border-danger/30
            bg-danger/5 p-3
          "
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />

          <p className="text-sm text-danger">
            {displayedError}
          </p>
        </div>
      )}


      {/* =================================================
          FORM ACTIONS
      ================================================= */}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          className={SECONDARY_BUTTON_CLASS_NAME}
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={submitDisabled}
          className="
            inline-flex items-center justify-center
            gap-2 rounded-lg bg-primary
            px-4 py-2.5 text-sm font-medium
            text-primary-foreground transition
            hover:opacity-90
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}

          {isSubmitting
            ? mode === "create"
              ? "Creating..."
              : "Saving..."
            : mode === "create"
              ? "Create group"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}