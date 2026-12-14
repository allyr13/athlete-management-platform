import type {
  Database,
} from "../database.types";

export type Athlete =
  Database["core"]["Tables"]["athletes"]["Row"];

export type TeamAthlete =
  Database["core"]["Tables"]["team_athletes"]["Row"];

export type AthletePosition =
  Database["core"]["Tables"]["athlete_positions"]["Row"];

export type SportPosition =
  Database["core"]["Tables"]["positions"]["Row"];

// =========================================================
// ROSTER STATUSES
// =========================================================

export const ROSTER_STATUSES = [
  {
    value: "active",
    label: "Active",
    description:
      "Currently participating with the team.",
  },
  {
    value: "inactive",
    label: "Inactive",
    description:
      "Temporarily inactive on the roster.",
  },
  {
    value: "redshirt",
    label: "Redshirt",
    description:
      "Athlete currently designated as redshirt.",
  },
  {
    value: "graduated",
    label: "Graduated",
    description:
      "Athlete has completed the program.",
  },
  {
    value: "transferred",
    label: "Transferred",
    description:
      "Athlete has transferred from the program.",
  },
  {
    value: "removed",
    label: "Removed",
    description:
      "Athlete is no longer assigned to the active roster.",
  },
] as const;

export type RosterStatus =
  (typeof ROSTER_STATUSES)[number]["value"];

export function isRosterStatus(
  value: string
): value is RosterStatus {
  return ROSTER_STATUSES.some(
    (status) => status.value === value
  );
}

export function formatRosterStatus(
  value: string
): string {
  return (
    ROSTER_STATUSES.find(
      (status) => status.value === value
    )?.label ?? value
  );
}

// =========================================================
// ROSTER POSITION
// =========================================================

export type RosterPosition = {
  id: string;
  positionId: string;
  name: string;
  abbreviation: string;
  isPrimary: boolean;
  sortOrder: number;
};

// =========================================================
// ROSTER ATHLETE
// =========================================================

export type RosterAthlete = {
  id: string;
  athleteId: string;
  teamId: string;
  organizationId: string;
  sportId: string;

  firstName: string;
  lastName: string;
  preferredName: string | null;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;

  jerseyNumber: string | null;
  rosterStatus: RosterStatus;

  isAthleteActive: boolean;

  joinedOn: string;
  leftOn: string | null;

  positions: RosterPosition[];

  createdAt: string;
  updatedAt: string;
};

// =========================================================
// ROSTER SUMMARY
// =========================================================

export type RosterSummary = {
  total: number;
  active: number;
  inactive: number;
  redshirt: number;
  graduated: number;
  transferred: number;
  removed: number;
  current: number;
  former: number;
};

// =========================================================
// ATHLETE FORM INPUTS
// =========================================================

export type CreateAthleteInput = {
  firstName: string;
  lastName: string;
  preferredName: string;
  email: string;
  jerseyNumber: string;
};

export type UpdateAthleteInput =
  CreateAthleteInput & {
    teamAthleteId: string;
  };

// =========================================================
// ATHLETE IDENTITY UTILITIES
// =========================================================

export function getAthleteDisplayName(
  firstName: string,
  lastName: string,
  preferredName?: string | null
): string {
  const givenName =
    preferredName?.trim() ||
    firstName.trim();

  return `${givenName} ${lastName.trim()}`.trim();
}

export function getAthleteInitials(
  firstName: string,
  lastName: string,
  preferredName?: string | null
): string {
  const givenName =
    preferredName?.trim() ||
    firstName.trim();

  return [
    givenName.charAt(0),
    lastName.trim().charAt(0),
  ]
    .join("")
    .toUpperCase();
}