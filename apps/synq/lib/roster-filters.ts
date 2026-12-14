import type {
  RosterAthlete,
  RosterStatus,
} from "@repo/supabase/types/athletes";

export type RosterStatusFilter =
  | "current"
  | "former"
  | "all"
  | RosterStatus;

export type RosterSortOption =
  | "last-name-asc"
  | "last-name-desc"
  | "first-name-asc"
  | "jersey-asc"
  | "jersey-desc"
  | "joined-newest"
  | "joined-oldest";

export type RosterFilters = {
  search: string;
  status: RosterStatusFilter;
  positionId: string;
  sort: RosterSortOption;
};

export type RosterPositionOption = {
  id: string;
  name: string;
  abbreviation: string;
};

export const DEFAULT_ROSTER_FILTERS: RosterFilters = {
  search: "",
  status: "current",
  positionId: "all",
  sort: "last-name-asc",
};

const CURRENT_STATUSES: RosterStatus[] = [
  "active",
  "inactive",
  "redshirt",
];

const FORMER_STATUSES: RosterStatus[] = [
  "graduated",
  "transferred",
  "removed",
];

const collator = new Intl.Collator("en-US", {
  sensitivity: "base",
  numeric: true,
});

// =========================================================
// TEXT NORMALIZATION
// =========================================================

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// =========================================================
// SEARCH
// =========================================================

function matchesSearch(
  athlete: RosterAthlete,
  search: string
): boolean {
  const normalizedSearch =
    normalizeText(search).replace(/#/g, "");

  if (!normalizedSearch) {
    return true;
  }

  const searchableText = normalizeText(
    [
      athlete.firstName,
      athlete.lastName,
      athlete.preferredName ?? "",
      athlete.displayName,
      athlete.email ?? "",
      athlete.jerseyNumber ?? "",
    ].join(" ")
  );

  const searchTerms =
    normalizedSearch.split(/\s+/);

  return searchTerms.every((term) =>
    searchableText.includes(term)
  );
}

// =========================================================
// STATUS FILTER
// =========================================================

function matchesStatus(
  athlete: RosterAthlete,
  status: RosterStatusFilter
): boolean {
  switch (status) {
    case "all":
      return true;

    case "current":
      return CURRENT_STATUSES.includes(
        athlete.rosterStatus
      );

    case "former":
      return FORMER_STATUSES.includes(
        athlete.rosterStatus
      );

    default:
      return athlete.rosterStatus === status;
  }
}

// =========================================================
// POSITION FILTER
// =========================================================

function matchesPosition(
  athlete: RosterAthlete,
  positionId: string
): boolean {
  if (positionId === "all") {
    return true;
  }

  if (positionId === "unassigned") {
    return athlete.positions.length === 0;
  }

  return athlete.positions.some(
    (position) => position.positionId === positionId
  );
}

// =========================================================
// NAME COMPARISON
// =========================================================

function compareNames(
  a: RosterAthlete,
  b: RosterAthlete
): number {
  return (
    collator.compare(a.lastName, b.lastName) ||
    collator.compare(a.firstName, b.firstName) ||
    collator.compare(a.id, b.id)
  );
}

// =========================================================
// JERSEY NUMBER COMPARISON
// =========================================================

function compareJerseyNumbers(
  a: RosterAthlete,
  b: RosterAthlete,
  descending: boolean
): number {
  const jerseyA = a.jerseyNumber;
  const jerseyB = b.jerseyNumber;

  // Athletes without jersey numbers
  // always appear last.

  if (jerseyA === null && jerseyB === null) {
    return compareNames(a, b);
  }

  if (jerseyA === null) {
    return 1;
  }

  if (jerseyB === null) {
    return -1;
  }

  const comparison = collator.compare(
    jerseyA,
    jerseyB
  );

  return (
    (descending ? -comparison : comparison) ||
    compareNames(a, b)
  );
}

// =========================================================
// SORTING
// =========================================================

function compareAthletes(
  a: RosterAthlete,
  b: RosterAthlete,
  sort: RosterSortOption
): number {
  switch (sort) {
    case "last-name-desc":
      return -compareNames(a, b);

    case "first-name-asc":
      return (
        collator.compare(
          a.preferredName || a.firstName,
          b.preferredName || b.firstName
        ) || compareNames(a, b)
      );

    case "jersey-asc":
      return compareJerseyNumbers(a, b, false);

    case "jersey-desc":
      return compareJerseyNumbers(a, b, true);

    case "joined-newest":
      return (
        b.joinedOn.localeCompare(a.joinedOn) ||
        compareNames(a, b)
      );

    case "joined-oldest":
      return (
        a.joinedOn.localeCompare(b.joinedOn) ||
        compareNames(a, b)
      );

    case "last-name-asc":
    default:
      return compareNames(a, b);
  }
}

export function getRosterPositionOptions(
  athletes: RosterAthlete[]
): RosterPositionOption[] {
  const positions = new Map<
    string,
    RosterPositionOption
  >();

  for (const athlete of athletes) {
    for (const position of athlete.positions) {
      positions.set(position.positionId, {
        id: position.positionId,
        name: position.name,
        abbreviation: position.abbreviation,
      });
    }
  }

  return Array.from(positions.values()).sort(
    (a, b) => collator.compare(a.name, b.name)
  );
}


export function filterRosterAthletes(
  athletes: RosterAthlete[],
  filters: RosterFilters
): RosterAthlete[] {
  return athletes
    .filter(
      (athlete) =>
        matchesSearch(athlete, filters.search) &&
        matchesStatus(athlete, filters.status) &&
        matchesPosition(
          athlete,
          filters.positionId
        )
    )
    .sort((a, b) =>
      compareAthletes(a, b, filters.sort)
    );
}

// =========================================================
// FILTER STATE
// =========================================================

export function hasActiveRosterFilters(
  filters: RosterFilters
): boolean {
  return (
    filters.search !==
      DEFAULT_ROSTER_FILTERS.search ||
    filters.status !==
      DEFAULT_ROSTER_FILTERS.status ||
    filters.positionId !==
      DEFAULT_ROSTER_FILTERS.positionId ||
    filters.sort !==
      DEFAULT_ROSTER_FILTERS.sort
  );
}