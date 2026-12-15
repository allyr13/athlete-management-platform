import {
  DEFAULT_PRACTICE_GROUP_COLOR,
  isCurrentPracticeGroupAthlete,
  resolvePracticeGroup,
  sortPracticeGroupAthletes,
  getUniquePracticeGroupAthletes,
  type PracticeGroup,
  type PracticeGroupMembershipType,
  type CreatePracticeGroupInput,
  type UpdatePracticeGroupInput,
} from "@repo/supabase/types/practice-groups";

import type {
  RosterAthlete,
} from "@repo/supabase/types/athletes";

import {
  createEmptyPracticeGroupForm,
  getPracticeGroupFormValues,
  normalizePracticeGroupIds,
  hasPracticeGroupChanges,
  createPracticeGroupFormSchema,
  updatePracticeGroupFormSchema,
  PRACTICE_GROUP_MAX_SORT_ORDER,
  type PracticeGroupFormValues,
  type PracticeGroupValidationResult,
} from "./practice-group-validation";


// =========================================================
// FORM TYPES
// =========================================================

export type PracticeGroupFormMode =
  "create" | "edit";

export type {
  PracticeGroupFormValues,
};

export type PracticeGroupFormPosition = {
  id: string;
};

export type PracticeGroupFormContext = {
  teamId: string;

  organizationId: string;

  roster: readonly RosterAthlete[];

  availablePositions:
    readonly PracticeGroupFormPosition[];
};


// =========================================================
// FORM PREVIEW
// =========================================================

export type PracticeGroupFormPreview = {
  membershipType:
    PracticeGroupMembershipType;

  athletes: RosterAthlete[];

  athleteCount: number;

  totalCurrentAthletes: number;

  coveragePercentage: number;

  selectedPositionCount: number;

  selectedAthleteCount: number;

  excludedTeamAthleteIds: string[];

  invalidPositionIds: string[];

  excludedAthleteCount: number;

  isEmpty: boolean;

  isValid: boolean;
};


// =========================================================
// EDIT FORM INITIALIZATION
// =========================================================

export type PracticeGroupEditFormState = {
  originalValues: PracticeGroupFormValues;

  values: PracticeGroupFormValues;

  excludedTeamAthleteIds: string[];

  excludedAthletes: RosterAthlete[];

  invalidPositionIds: string[];

  requiresAssignmentCleanup: boolean;
};


// =========================================================
// CURRENT ROSTER
// =========================================================

export function getPracticeGroupFormRoster(
  context: PracticeGroupFormContext
): RosterAthlete[] {
  return sortPracticeGroupAthletes(
    getUniquePracticeGroupAthletes(
      context.roster.filter(
        (athlete) =>
          athlete.teamId ===
            context.teamId &&
          athlete.organizationId ===
            context.organizationId &&
          isCurrentPracticeGroupAthlete(
            athlete
          )
      )
    )
  );
}


// =========================================================
// ELIGIBLE ATHLETE IDS
// =========================================================

export function getEligiblePracticeGroupAthleteIds(
  context: PracticeGroupFormContext
): string[] {
  return normalizePracticeGroupIds(
    getPracticeGroupFormRoster(
      context
    ).map(
      (athlete) => athlete.id
    )
  );
}


// =========================================================
// AVAILABLE POSITION IDS
// =========================================================

export function getAvailablePracticeGroupPositionIds(
  context: PracticeGroupFormContext
): string[] {
  return normalizePracticeGroupIds(
    context.availablePositions.map(
      (position) => position.id
    )
  );
}


// =========================================================
// NEXT SORT ORDER
// =========================================================

export function getNextPracticeGroupSortOrder(
  groups: readonly PracticeGroup[]
): number {
  if (groups.length === 0) {
    return 0;
  }

  const highestSortOrder =
    groups.reduce(
      (highest, group) =>
        Math.max(
          highest,
          group.sortOrder
        ),
      0
    );

  return Math.min(
    highestSortOrder + 1,
    PRACTICE_GROUP_MAX_SORT_ORDER
  );
}


// =========================================================
// CREATE INITIAL FORM
// =========================================================

export function createInitialPracticeGroupForm(
  groups: readonly PracticeGroup[] = [],

  color = DEFAULT_PRACTICE_GROUP_COLOR
): PracticeGroupFormValues {
  return createEmptyPracticeGroupForm(
    getNextPracticeGroupSortOrder(
      groups
    ),
    color
  );
}


// =========================================================
// CREATE EDIT FORM
// =========================================================

export function createEditPracticeGroupForm(
  group: PracticeGroup,

  context: PracticeGroupFormContext
): PracticeGroupEditFormState {
  if (
    group.teamId !== context.teamId ||
    group.organizationId !==
      context.organizationId
  ) {
    throw new Error(
      "Practice group does not belong to the active workspace."
    );
  }

  const originalValues =
    getPracticeGroupFormValues(
      group
    );

  const eligibleAthleteIds =
    new Set(
      getEligiblePracticeGroupAthleteIds(
        context
      )
    );

  const availablePositionIds =
    new Set(
      getAvailablePracticeGroupPositionIds(
        context
      )
    );

  const selectedAthleteIds =
    normalizePracticeGroupIds(
      originalValues.teamAthleteIds
    );

  const selectedPositionIds =
    normalizePracticeGroupIds(
      originalValues.positionIds
    );


  // =======================================================
  // HISTORICAL OR INELIGIBLE ATHLETES
  // =======================================================

  const excludedTeamAthleteIds =
    selectedAthleteIds.filter(
      (id) =>
        !eligibleAthleteIds.has(id)
    );

  const excludedIdSet =
    new Set(
      excludedTeamAthleteIds
    );

  const excludedAthletes =
    sortPracticeGroupAthletes(
      getUniquePracticeGroupAthletes(
        context.roster.filter(
          (athlete) =>
            athlete.teamId ===
              context.teamId &&
            athlete.organizationId ===
              context.organizationId &&
            excludedIdSet.has(
              athlete.id.toLowerCase()
            )
        )
      )
    );


  // =======================================================
  // INVALID POSITION ASSIGNMENTS
  // =======================================================

  const invalidPositionIds =
    selectedPositionIds.filter(
      (id) =>
        !availablePositionIds.has(id)
    );


  // =======================================================
  // CLEAN EDITABLE ASSIGNMENTS
  // =======================================================

  const values: PracticeGroupFormValues = {
    ...originalValues,

    positionIds:
      originalValues.membershipType ===
      "position_based"
        ? selectedPositionIds.filter(
            (id) =>
              availablePositionIds.has(id)
          )
        : [],

    teamAthleteIds:
      originalValues.membershipType ===
      "manual"
        ? selectedAthleteIds.filter(
            (id) =>
              eligibleAthleteIds.has(id)
          )
        : [],
  };

  return {
    originalValues,

    values,

    excludedTeamAthleteIds,

    excludedAthletes,

    invalidPositionIds,

    requiresAssignmentCleanup:
      excludedTeamAthleteIds.length > 0 ||
      invalidPositionIds.length > 0 ||
      !(
        originalValues.positionIds.length ===
          values.positionIds.length &&
        originalValues.teamAthleteIds.length ===
          values.teamAthleteIds.length
      ),
  };
}


// =========================================================
// UPDATE GROUP NAME
// =========================================================

export function updatePracticeGroupName(
  values: PracticeGroupFormValues,

  name: string
): PracticeGroupFormValues {
  return {
    ...values,
    name,
  };
}


// =========================================================
// UPDATE DESCRIPTION
// =========================================================

export function updatePracticeGroupDescription(
  values: PracticeGroupFormValues,

  description: string
): PracticeGroupFormValues {
  return {
    ...values,
    description,
  };
}


// =========================================================
// UPDATE MEMBERSHIP TYPE
// =========================================================

export function updatePracticeGroupMembershipType(
  values: PracticeGroupFormValues,

  membershipType: PracticeGroupMembershipType
): PracticeGroupFormValues {
  if (
    values.membershipType ===
    membershipType
  ) {
    return values;
  }

  return {
    ...values,

    membershipType,

    positionIds: [],

    teamAthleteIds: [],
  };
}


// =========================================================
// UPDATE GROUP COLOR
// =========================================================

export function updatePracticeGroupColor(
  values: PracticeGroupFormValues,

  color: string
): PracticeGroupFormValues {
  return {
    ...values,

    color: color.toUpperCase(),
  };
}


// =========================================================
// UPDATE SORT ORDER
// =========================================================

export function updatePracticeGroupSortOrder(
  values: PracticeGroupFormValues,

  sortOrder: number
): PracticeGroupFormValues {
  return {
    ...values,
    sortOrder,
  };
}


// =========================================================
// TOGGLE POSITION
// =========================================================

export function togglePracticeGroupPosition(
  values: PracticeGroupFormValues,

  positionId: string,

  context: PracticeGroupFormContext
): PracticeGroupFormValues {
  if (
    values.membershipType !==
    "position_based"
  ) {
    return values;
  }

  const normalizedId =
    positionId.toLowerCase();

  const availablePositionIds =
    new Set(
      getAvailablePracticeGroupPositionIds(
        context
      )
    );

  const selectedIds =
    new Set(
      normalizePracticeGroupIds(
        values.positionIds
      )
    );

  if (
    selectedIds.has(normalizedId)
  ) {
    selectedIds.delete(
      normalizedId
    );
  } else {
    if (
      !availablePositionIds.has(
        normalizedId
      )
    ) {
      return values;
    }

    selectedIds.add(
      normalizedId
    );
  }

  return {
    ...values,

    positionIds:
      normalizePracticeGroupIds(
        Array.from(selectedIds)
      ),

    teamAthleteIds: [],
  };
}


// =========================================================
// SELECT ALL POSITIONS
// =========================================================

export function selectAllPracticeGroupPositions(
  values: PracticeGroupFormValues,

  context: PracticeGroupFormContext
): PracticeGroupFormValues {
  if (
    values.membershipType !==
    "position_based"
  ) {
    return values;
  }

  return {
    ...values,

    positionIds:
      getAvailablePracticeGroupPositionIds(
        context
      ),

    teamAthleteIds: [],
  };
}


// =========================================================
// CLEAR POSITIONS
// =========================================================

export function clearPracticeGroupPositions(
  values: PracticeGroupFormValues
): PracticeGroupFormValues {
  return {
    ...values,

    positionIds: [],
  };
}


// =========================================================
// TOGGLE ATHLETE
// =========================================================

export function togglePracticeGroupAthlete(
  values: PracticeGroupFormValues,

  teamAthleteId: string,

  context: PracticeGroupFormContext
): PracticeGroupFormValues {
  if (
    values.membershipType !==
    "manual"
  ) {
    return values;
  }

  const normalizedId =
    teamAthleteId.toLowerCase();

  const eligibleAthleteIds =
    new Set(
      getEligiblePracticeGroupAthleteIds(
        context
      )
    );

  const selectedIds =
    new Set(
      normalizePracticeGroupIds(
        values.teamAthleteIds
      )
    );

  if (
    selectedIds.has(normalizedId)
  ) {
    selectedIds.delete(
      normalizedId
    );
  } else {
    if (
      !eligibleAthleteIds.has(
        normalizedId
      )
    ) {
      return values;
    }

    selectedIds.add(
      normalizedId
    );
  }

  return {
    ...values,

    positionIds: [],

    teamAthleteIds:
      normalizePracticeGroupIds(
        Array.from(selectedIds)
      ),
  };
}


// =========================================================
// SELECT ALL ATHLETES
// =========================================================

export function selectAllPracticeGroupAthletes(
  values: PracticeGroupFormValues,

  context: PracticeGroupFormContext
): PracticeGroupFormValues {
  if (
    values.membershipType !==
    "manual"
  ) {
    return values;
  }

  return {
    ...values,

    positionIds: [],

    teamAthleteIds:
      getEligiblePracticeGroupAthleteIds(
        context
      ),
  };
}


// =========================================================
// SELECT FILTERED ATHLETES
// =========================================================

export function selectPracticeGroupAthletes(
  values: PracticeGroupFormValues,

  teamAthleteIds: readonly string[],

  context: PracticeGroupFormContext
): PracticeGroupFormValues {
  if (
    values.membershipType !==
    "manual"
  ) {
    return values;
  }

  const eligibleIds =
    new Set(
      getEligiblePracticeGroupAthleteIds(
        context
      )
    );

  const selectedIds =
    normalizePracticeGroupIds([
      ...values.teamAthleteIds,

      ...teamAthleteIds,
    ]).filter(
      (id) => eligibleIds.has(id)
    );

  return {
    ...values,

    positionIds: [],

    teamAthleteIds:
      selectedIds,
  };
}


// =========================================================
// DESELECT FILTERED ATHLETES
// =========================================================

export function deselectPracticeGroupAthletes(
  values: PracticeGroupFormValues,

  teamAthleteIds: readonly string[]
): PracticeGroupFormValues {
  if (
    values.membershipType !==
    "manual"
  ) {
    return values;
  }

  const excludedIds =
    new Set(
      normalizePracticeGroupIds(
        teamAthleteIds
      )
    );

  return {
    ...values,

    teamAthleteIds:
      normalizePracticeGroupIds(
        values.teamAthleteIds
      ).filter(
        (id) =>
          !excludedIds.has(id)
      ),
  };
}


// =========================================================
// CLEAR ATHLETES
// =========================================================

export function clearPracticeGroupAthletes(
  values: PracticeGroupFormValues
): PracticeGroupFormValues {
  return {
    ...values,

    teamAthleteIds: [],
  };
}


// =========================================================
// VALIDATE FORM AGAINST WORKSPACE
// =========================================================

export function validatePracticeGroupForm(
  values: PracticeGroupFormValues,

  context: PracticeGroupFormContext,

  mode: PracticeGroupFormMode = "create"
): PracticeGroupValidationResult {
  const schema =
    mode === "edit"
      ? updatePracticeGroupFormSchema
      : createPracticeGroupFormSchema;

  const result =
    schema.safeParse(values);

  if (!result.success) {
    return {
      success: false,

      error:
        result.error.issues[0]?.message ??
        "Invalid practice group configuration.",
    };
  }

  const availablePositionIds =
    new Set(
      getAvailablePracticeGroupPositionIds(
        context
      )
    );

  const eligibleAthleteIds =
    new Set(
      getEligiblePracticeGroupAthleteIds(
        context
      )
    );

  const invalidPositionIds =
    result.data.positionIds.filter(
      (id) =>
        !availablePositionIds.has(
          id.toLowerCase()
        )
    );

  if (
    invalidPositionIds.length > 0
  ) {
    return {
      success: false,

      error:
        "One or more selected positions are no longer available.",
    };
  }

  const invalidAthleteIds =
    result.data.teamAthleteIds.filter(
      (id) =>
        !eligibleAthleteIds.has(
          id.toLowerCase()
        )
    );

  if (
    invalidAthleteIds.length > 0
  ) {
    return {
      success: false,

      error:
        "One or more selected athletes are no longer eligible.",
    };
  }

  return {
    success: true,
  };
}


// =========================================================
// LIVE MEMBERSHIP PREVIEW
// =========================================================

export function getPracticeGroupFormPreview(
  values: PracticeGroupFormValues,

  context: PracticeGroupFormContext
): PracticeGroupFormPreview {
  const currentRoster =
    getPracticeGroupFormRoster(
      context
    );

  const availablePositionIds =
    new Set(
      getAvailablePracticeGroupPositionIds(
        context
      )
    );

  const selectedPositionIds =
    normalizePracticeGroupIds(
      values.positionIds
    );

  const selectedAthleteIds =
    normalizePracticeGroupIds(
      values.teamAthleteIds
    );

  const invalidPositionIds =
    selectedPositionIds.filter(
      (id) =>
        !availablePositionIds.has(id)
    );


  // =======================================================
  // TEMPORARY PREVIEW GROUP
  // =======================================================

  const previewGroup: PracticeGroup = {
    id: "practice-group-preview",

    teamId:
      context.teamId,

    organizationId:
      context.organizationId,

    name:
      values.name.trim() ||
      "Untitled group",

    description:
      values.description.trim() ||
      null,

    membershipType:
      values.membershipType,

    color:
      values.color,

    sortOrder:
      values.sortOrder,

    isActive: true,

    positionIds:
      values.membershipType ===
      "position_based"
        ? selectedPositionIds.filter(
            (id) =>
              availablePositionIds.has(id)
          )
        : [],

    teamAthleteIds:
      values.membershipType ===
      "manual"
        ? selectedAthleteIds
        : [],

    createdAt: "",

    updatedAt: "",
  };


  // =======================================================
  // RESOLVE PREVIEW MEMBERSHIP
  // =======================================================

  const resolved =
    resolvePracticeGroup(
      previewGroup,
      currentRoster
    );

  const totalCurrentAthletes =
    currentRoster.length;

  const coveragePercentage =
    totalCurrentAthletes > 0
      ? Math.round(
          (
            resolved.athleteCount /
            totalCurrentAthletes
          ) * 100
        )
      : 0;

  const validation =
    validatePracticeGroupForm(
      values,
      context
    );

  return {
    membershipType:
      values.membershipType,

    athletes:
      resolved.athletes,

    athleteCount:
      resolved.athleteCount,

    totalCurrentAthletes,

    coveragePercentage,

    selectedPositionCount:
      selectedPositionIds.length,

    selectedAthleteCount:
      selectedAthleteIds.length,

    excludedTeamAthleteIds:
      resolved.excludedTeamAthleteIds,

    invalidPositionIds,

    excludedAthleteCount:
      resolved.excludedAthleteCount,

    isEmpty:
      resolved.isEmpty,

    isValid:
      validation.success,
  };
}


// =========================================================
// DETECT UNSAVED CHANGES
// =========================================================

export function hasPracticeGroupFormChanges(
  originalValues: PracticeGroupFormValues,

  updatedValues: PracticeGroupFormValues
): boolean {
  return hasPracticeGroupChanges(
    originalValues,
    updatedValues
  );
}


// =========================================================
// NORMALIZE CREATE INPUT
// =========================================================

export function toCreatePracticeGroupInput(
  values: PracticeGroupFormValues
): CreatePracticeGroupInput {
  const parsed =
    createPracticeGroupFormSchema.parse(
      values
    );

  return {
    name:
      parsed.name,

    description:
      parsed.description,

    membershipType:
      parsed.membershipType,

    color:
      parsed.color,

    sortOrder:
      parsed.sortOrder,

    positionIds:
      normalizePracticeGroupIds(
        parsed.positionIds
      ),

    teamAthleteIds:
      normalizePracticeGroupIds(
        parsed.teamAthleteIds
      ),
  };
}


// =========================================================
// NORMALIZE UPDATE INPUT
// =========================================================

export function toUpdatePracticeGroupInput(
  practiceGroupId: string,

  values: PracticeGroupFormValues
): UpdatePracticeGroupInput {
  return {
    practiceGroupId,

    ...toCreatePracticeGroupInput(
      values
    ),
  };
}