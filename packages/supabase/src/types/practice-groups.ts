import type { Database } from "../database.types";

import type { RosterAthlete } from "./athletes";


// =========================================================
// DATABASE ROW TYPES
// =========================================================

export type PracticeGroupRow =
  Database["synq"]["Tables"]["practice_groups"]["Row"];

export type PracticeGroupPositionRow =
  Database["synq"]["Tables"]["practice_group_positions"]["Row"];

export type PracticeGroupMemberRow =
  Database["synq"]["Tables"]["practice_group_members"]["Row"];


// =========================================================
// MEMBERSHIP TYPES
// =========================================================

export const PRACTICE_GROUP_MEMBERSHIP_TYPES = [
  {
    value: "all_roster",
    label: "Full roster",
    description:
      "Automatically includes all current roster athletes.",
  },
  {
    value: "position_based",
    label: "Position based",
    description:
      "Automatically includes athletes matching selected positions.",
  },
  {
    value: "manual",
    label: "Manual selection",
    description:
      "Includes individually selected roster athletes.",
  },
] as const;

export type PracticeGroupMembershipType =
  (typeof PRACTICE_GROUP_MEMBERSHIP_TYPES)[number]["value"];


// =========================================================
// DEFAULTS
// =========================================================

export const DEFAULT_PRACTICE_GROUP_COLOR =
  "#17452E";

export const PRACTICE_GROUP_COLORS = [
  { value: "#17452E", label: "Green" },
  { value: "#D5AE4A", label: "Gold" },
  { value: "#2563EB", label: "Blue" },
  { value: "#7C3AED", label: "Purple" },
  { value: "#0D9488", label: "Teal" },
  { value: "#EA580C", label: "Orange" },
  { value: "#DC2626", label: "Red" },
  { value: "#DB2777", label: "Pink" },
  { value: "#475569", label: "Slate" },
] as const;


// =========================================================
// PRACTICE GROUP TYPES
// =========================================================

export type PracticeGroup = {
  id: string;
  teamId: string;
  organizationId: string;

  name: string;
  description: string | null;

  membershipType: PracticeGroupMembershipType;

  color: string;
  sortOrder: number;
  isActive: boolean;

  positionIds: string[];
  teamAthleteIds: string[];

  createdAt: string;
  updatedAt: string;
};

export type ResolvedPracticeGroup =
  PracticeGroup & {
    athletes: RosterAthlete[];
    athleteCount: number;

    excludedTeamAthleteIds: string[];
    excludedAthleteCount: number;

    isEmpty: boolean;
    isSchedulable: boolean;
  };


// =========================================================
// MUTATION INPUT TYPES
// =========================================================

export type CreatePracticeGroupInput = {
  name: string;
  description: string;

  membershipType: PracticeGroupMembershipType;

  color: string;
  sortOrder: number;

  positionIds: string[];
  teamAthleteIds: string[];
};

export type UpdatePracticeGroupInput =
  CreatePracticeGroupInput & {
    practiceGroupId: string;
  };


// =========================================================
// SUMMARY TYPES
// =========================================================

export type PracticeGroupSummary = {
  totalGroups: number;
  activeGroups: number;
  inactiveGroups: number;

  allRosterGroups: number;
  positionBasedGroups: number;
  manualGroups: number;

  emptyGroups: number;
  activeEmptyGroups: number;
  schedulableGroups: number;

  totalCurrentAthletes: number;

  athletesInActiveGroups: number;
  athletesWithoutActiveGroups: number;

  totalActiveMemberships: number;
  averageActiveGroupSize: number;

  coveragePercentage: number;
};


// =========================================================
// TYPE GUARDS
// =========================================================

export function isPracticeGroupMembershipType(
  value: unknown
): value is PracticeGroupMembershipType {
  return PRACTICE_GROUP_MEMBERSHIP_TYPES.some(
    (type) => type.value === value
  );
}

export function isPracticeGroupColor(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(value)
  );
}


// =========================================================
// FORMATTERS
// =========================================================

export function formatPracticeGroupMembershipType(
  value: PracticeGroupMembershipType
): string {
  return (
    PRACTICE_GROUP_MEMBERSHIP_TYPES.find(
      (type) => type.value === value
    )?.label ?? value
  );
}

export function getPracticeGroupMembershipDescription(
  value: PracticeGroupMembershipType
): string {
  return (
    PRACTICE_GROUP_MEMBERSHIP_TYPES.find(
      (type) => type.value === value
    )?.description ?? ""
  );
}


// =========================================================
// ROSTER ELIGIBILITY
// =========================================================

export function isCurrentPracticeGroupAthlete(
  athlete: RosterAthlete
): boolean {
  return (
    athlete.isAthleteActive &&
    (
      athlete.rosterStatus === "active" ||
      athlete.rosterStatus === "inactive" ||
      athlete.rosterStatus === "redshirt"
    )
  );
}


// =========================================================
// SORTING
// =========================================================

export function sortPracticeGroupAthletes(
  athletes: readonly RosterAthlete[]
): RosterAthlete[] {
  return [...athletes].sort(
    (a, b) =>
      a.lastName.localeCompare(b.lastName) ||
      a.firstName.localeCompare(b.firstName) ||
      a.id.localeCompare(b.id)
  );
}

export function sortPracticeGroups<
  T extends PracticeGroup
>(
  groups: readonly T[]
): T[] {
  return [...groups].sort(
    (a, b) =>
      Number(b.isActive) - Number(a.isActive) ||
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id)
  );
}


// =========================================================
// UNIQUE ROSTER ATHLETES
// =========================================================

export function getUniquePracticeGroupAthletes(
  athletes: readonly RosterAthlete[]
): RosterAthlete[] {
  const uniqueAthletes =
    new Map<string, RosterAthlete>();

  for (const athlete of athletes) {
    if (!uniqueAthletes.has(athlete.id)) {
      uniqueAthletes.set(
        athlete.id,
        athlete
      );
    }
  }

  return Array.from(
    uniqueAthletes.values()
  );
}


// =========================================================
// RESOLVE GROUP MEMBERSHIP
// =========================================================

export function resolvePracticeGroup(
  group: PracticeGroup,
  roster: readonly RosterAthlete[]
): ResolvedPracticeGroup {
  const currentRoster =
    getUniquePracticeGroupAthletes(
      roster.filter(
        (athlete) =>
          athlete.teamId === group.teamId &&
          athlete.organizationId ===
            group.organizationId &&
          isCurrentPracticeGroupAthlete(
            athlete
          )
      )
    );

  let athletes: RosterAthlete[] = [];

  let excludedTeamAthleteIds: string[] = [];


  // =======================================================
  // FULL ROSTER
  // =======================================================

  if (group.membershipType === "all_roster") {
    athletes = currentRoster;
  }


  // =======================================================
  // POSITION-BASED MEMBERSHIP
  // =======================================================

  if (group.membershipType === "position_based") {
    const selectedPositions = new Set(
      group.positionIds
    );

    athletes = currentRoster.filter(
      (athlete) =>
        athlete.positions.some(
          (position) =>
            selectedPositions.has(
              position.positionId
            )
        )
    );
  }


  // =======================================================
  // MANUAL MEMBERSHIP
  // =======================================================

  if (group.membershipType === "manual") {
    const selectedAthletes = new Set(
      group.teamAthleteIds
    );

    athletes = currentRoster.filter(
      (athlete) =>
        selectedAthletes.has(athlete.id)
    );

    const resolvedAthleteIds = new Set(
      athletes.map(
        (athlete) => athlete.id
      )
    );

    excludedTeamAthleteIds = Array.from(
      selectedAthletes
    ).filter(
      (id) => !resolvedAthleteIds.has(id)
    );
  }


  // =======================================================
  // FINAL RESOLUTION
  // =======================================================

  const resolvedAthletes =
    sortPracticeGroupAthletes(
      getUniquePracticeGroupAthletes(
        athletes
      )
    );

  return {
    ...group,

    athletes: resolvedAthletes,

    athleteCount:
      resolvedAthletes.length,

    excludedTeamAthleteIds,

    excludedAthleteCount:
      excludedTeamAthleteIds.length,

    isEmpty:
      resolvedAthletes.length === 0,

    isSchedulable:
      group.isActive &&
      resolvedAthletes.length > 0,
  };
}


// =========================================================
// RESOLVE MULTIPLE GROUPS
// =========================================================

export function resolvePracticeGroups(
  groups: readonly PracticeGroup[],
  roster: readonly RosterAthlete[]
): ResolvedPracticeGroup[] {
  return sortPracticeGroups(
    groups.map(
      (group) =>
        resolvePracticeGroup(
          group,
          roster
        )
    )
  );
}


// =========================================================
// ATHLETE GROUP MEMBERSHIPS
// =========================================================

export function getAthletePracticeGroups(
  teamAthleteId: string,
  groups: readonly ResolvedPracticeGroup[],
  activeOnly = true
): ResolvedPracticeGroup[] {
  return sortPracticeGroups(
    groups.filter(
      (group) =>
        (!activeOnly || group.isActive) &&
        group.athletes.some(
          (athlete) =>
            athlete.id === teamAthleteId
        )
    )
  );
}


// =========================================================
// COMBINE GROUP ATHLETES
// =========================================================

export function getCombinedPracticeGroupAthletes(
  groups: readonly ResolvedPracticeGroup[],
  activeOnly = true
): RosterAthlete[] {
  const athletes = groups
    .filter(
      (group) =>
        !activeOnly || group.isActive
    )
    .flatMap(
      (group) => group.athletes
    );

  return sortPracticeGroupAthletes(
    getUniquePracticeGroupAthletes(
      athletes
    )
  );
}


// =========================================================
// GROUP MEMBERSHIP MAP
// =========================================================

export function groupPracticeGroupsByAthlete(
  groups: readonly ResolvedPracticeGroup[],
  activeOnly = true
): Map<string, ResolvedPracticeGroup[]> {
  const memberships =
    new Map<string, ResolvedPracticeGroup[]>();

  for (const group of sortPracticeGroups(groups)) {
    if (activeOnly && !group.isActive) {
      continue;
    }

    for (const athlete of group.athletes) {
      const existing =
        memberships.get(athlete.id) ?? [];

      existing.push(group);

      memberships.set(
        athlete.id,
        existing
      );
    }
  }

  return memberships;
}


// =========================================================
// PRACTICE GROUP SUMMARY
// =========================================================

export function getPracticeGroupSummary(
  groups: readonly ResolvedPracticeGroup[],
  roster: readonly RosterAthlete[]
): PracticeGroupSummary {
  const currentRoster =
    getUniquePracticeGroupAthletes(
      roster.filter(
        isCurrentPracticeGroupAthlete
      )
    );

  const activeGroups = groups.filter(
    (group) => group.isActive
  );

  const currentAthleteIds = new Set(
    currentRoster.map(
      (athlete) => athlete.id
    )
  );

  const coveredAthletes = new Set<string>();

  let totalActiveMemberships = 0;

  for (const group of activeGroups) {
    const memberIds = new Set(
      group.athletes
        .filter(
          (athlete) =>
            currentAthleteIds.has(
              athlete.id
            )
        )
        .map(
          (athlete) => athlete.id
        )
    );

    totalActiveMemberships +=
      memberIds.size;

    for (const id of memberIds) {
      coveredAthletes.add(id);
    }
  }

  const totalCurrentAthletes =
    currentRoster.length;

  const athletesInActiveGroups =
    coveredAthletes.size;

  return {
    totalGroups: groups.length,

    activeGroups: activeGroups.length,

    inactiveGroups:
      groups.length - activeGroups.length,

    allRosterGroups:
      groups.filter(
        (group) =>
          group.membershipType === "all_roster"
      ).length,

    positionBasedGroups:
      groups.filter(
        (group) =>
          group.membershipType === "position_based"
      ).length,

    manualGroups:
      groups.filter(
        (group) =>
          group.membershipType === "manual"
      ).length,

    emptyGroups:
      groups.filter(
        (group) => group.isEmpty
      ).length,

    activeEmptyGroups:
      activeGroups.filter(
        (group) => group.isEmpty
      ).length,

    schedulableGroups:
      groups.filter(
        (group) => group.isSchedulable
      ).length,

    totalCurrentAthletes,

    athletesInActiveGroups,

    athletesWithoutActiveGroups:
      totalCurrentAthletes -
      athletesInActiveGroups,

    totalActiveMemberships,

    averageActiveGroupSize:
      activeGroups.length > 0
        ? totalActiveMemberships /
          activeGroups.length
        : 0,

    coveragePercentage:
      totalCurrentAthletes > 0
        ? Math.round(
            (
              athletesInActiveGroups /
              totalCurrentAthletes
            ) * 100
          )
        : 0,
  };
}