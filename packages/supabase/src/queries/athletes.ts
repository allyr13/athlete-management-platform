import {
  createClient,
} from "../server";

import {
  getAthleteDisplayName,
  isRosterStatus,
  type RosterAthlete,
  type RosterPosition,
  type RosterSummary,
} from "../types/athletes";

// =========================================================
// SHARED ROSTER QUERY
// =========================================================

const ROSTER_SELECT = `
  id,
  athlete_id,
  team_id,
  organization_id,
  sport_id,
  jersey_number,
  roster_status,
  joined_on,
  left_on,
  created_at,
  updated_at,

  athlete:athletes!inner (
    id,
    first_name,
    last_name,
    preferred_name,
    email,
    avatar_url,
    is_active
  ),

  athlete_positions (
    id,
    position_id,
    is_primary,

    position:positions!inner (
      id,
      name,
      abbreviation,
      sort_order
    )
  )
` as const;

// =========================================================
// QUERY RESULT TYPES
// =========================================================

type RosterQueryRow = {
  id: string;
  athlete_id: string;
  team_id: string;
  organization_id: string;
  sport_id: string;

  jersey_number: string | null;
  roster_status: string;

  joined_on: string;
  left_on: string | null;

  created_at: string;
  updated_at: string;

  athlete: {
    id: string;
    first_name: string;
    last_name: string;
    preferred_name: string | null;
    email: string | null;
    avatar_url: string | null;
    is_active: boolean;
  };

  athlete_positions: {
    id: string;
    position_id: string;
    is_primary: boolean;

    position: {
      id: string;
      name: string;
      abbreviation: string;
      sort_order: number;
    };
  }[];
};

// =========================================================
// NORMALIZE ROSTER DATA
// =========================================================

function normalizeRosterAthlete(
  row: RosterQueryRow
): RosterAthlete {
  if (!isRosterStatus(row.roster_status)) {
    throw new Error(
      `Unexpected roster status: ${row.roster_status}`
    );
  }

  const positions: RosterPosition[] =
    row.athlete_positions
      .map((item) => ({
        id: item.id,
        positionId: item.position_id,
        name: item.position.name,
        abbreviation:
          item.position.abbreviation,
        isPrimary: item.is_primary,
        sortOrder: item.position.sort_order,
      }))
      .sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) {
          return a.isPrimary ? -1 : 1;
        }

        return (
          a.sortOrder - b.sortOrder ||
          a.name.localeCompare(b.name)
        );
      });

  return {
    id: row.id,
    athleteId: row.athlete_id,
    teamId: row.team_id,
    organizationId: row.organization_id,
    sportId: row.sport_id,

    firstName: row.athlete.first_name,
    lastName: row.athlete.last_name,
    preferredName:
      row.athlete.preferred_name,

    displayName: getAthleteDisplayName(
      row.athlete.first_name,
      row.athlete.last_name,
      row.athlete.preferred_name
    ),

    email: row.athlete.email,
    avatarUrl: row.athlete.avatar_url,

    jerseyNumber: row.jersey_number,
    rosterStatus: row.roster_status,

    isAthleteActive: row.athlete.is_active,

    joinedOn: row.joined_on,
    leftOn: row.left_on,

    positions,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// =========================================================
// GET TEAM ROSTER
// =========================================================

export async function getTeamRoster(
  teamId: string
): Promise<RosterAthlete[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("team_athletes")
    .select(ROSTER_SELECT)
    .eq("team_id", teamId);

  if (error) {
    throw new Error(
      `Unable to retrieve team roster: ${error.message}`
    );
  }

  return (data ?? [])
    .map(normalizeRosterAthlete)
    .sort((a, b) => {
      return (
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName) ||
        a.id.localeCompare(b.id)
      );
    });
}

// =========================================================
// GET INDIVIDUAL ROSTER ATHLETE
// =========================================================

export async function getRosterAthlete(
  teamId: string,
  teamAthleteId: string
): Promise<RosterAthlete | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("team_athletes")
    .select(ROSTER_SELECT)
    .eq("team_id", teamId)
    .eq("id", teamAthleteId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to retrieve athlete: ${error.message}`
    );
  }

  if (!data) {
    return null;
  }

  return normalizeRosterAthlete(data);
}

// =========================================================
// GET ACTIVE ROSTER ATHLETES
// =========================================================

export async function getActiveTeamRoster(
  teamId: string
): Promise<RosterAthlete[]> {
  const roster =
    await getTeamRoster(teamId);

  return roster.filter(
    (athlete) =>
      athlete.rosterStatus === "active" &&
      athlete.isAthleteActive
  );
}

// =========================================================
// GET AVAILABLE SPORT POSITIONS
// =========================================================

export async function getSportPositions(
  sportId: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("positions")
    .select(
      `
        id,
        sport_id,
        name,
        abbreviation,
        description,
        sort_order
      `
    )
    .eq("sport_id", sportId)
    .eq("is_active", true)
    .order("sort_order", {
      ascending: true,
    })
    .order("name", {
      ascending: true,
    });

  if (error) {
    throw new Error(
      `Unable to retrieve sport positions: ${error.message}`
    );
  }

  return data ?? [];
}

export type AvailableSportPosition =
  Awaited<
    ReturnType<typeof getSportPositions>
  >[number];

// =========================================================
// ATHLETE IDENTITY PERMISSIONS
// =========================================================

export async function canEditAthleteIdentity(
  athleteId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "can_edit_athlete_identity",
    {
      p_athlete_id: athleteId,
    }
  );

  if (error) {
    throw new Error(
      `Unable to retrieve athlete permissions: ${error.message}`
    );
  }

  return data === true;
}

// =========================================================
// COMPUTE ROSTER SUMMARY
// =========================================================

export function getRosterSummary(
  roster: RosterAthlete[]
): RosterSummary {
  const summary: RosterSummary = {
    total: roster.length,
    active: 0,
    inactive: 0,
    redshirt: 0,
    graduated: 0,
    transferred: 0,
    removed: 0,
    current: 0,
    former: 0,
  };

  for (const athlete of roster) {
    summary[athlete.rosterStatus]++;
  }

  summary.current =
    summary.active +
    summary.inactive +
    summary.redshirt;

  summary.former =
    summary.graduated +
    summary.transferred +
    summary.removed;

  return summary;
}