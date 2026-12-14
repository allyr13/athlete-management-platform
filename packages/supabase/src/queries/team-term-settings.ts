import "server-only";

import {
  createClient,
} from "../server";

import {
  getAcademicTerm,
  getAcademicTerms,
} from "./academic-terms";

import {
  normalizeTeamTermSettings,
  getWorkingAcademicTermState,
  type TeamTermSettings,
  type WorkingAcademicTerm,
  type WorkingAcademicTermContext,
} from "../types/team-term-settings";

import type {
  AcademicTerm,
} from "../types/academic-terms";


// =========================================================
// SELECT CONFIGURATION
// =========================================================

const TEAM_TERM_SETTINGS_SELECT = `
  team_id,
  organization_id,
  academic_term_id,
  selected_by,
  created_at,
  updated_at
` as const;


// =========================================================
// GET TEAM TERM SETTINGS
// =========================================================

export async function getTeamTermSettings(
  teamId: string,
  organizationId: string
): Promise<TeamTermSettings | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .from("team_term_settings")
    .select(TEAM_TERM_SETTINGS_SELECT)
    .eq("team_id", teamId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to retrieve team academic term settings: ${error.message}`
    );
  }

  if (!data) {
    return null;
  }

  return normalizeTeamTermSettings(data);
}


// =========================================================
// CHECK TEAM TERM MANAGEMENT PERMISSIONS
// =========================================================

export async function canManageTeamTermSettings(
  teamId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .rpc("can_manage_team_term_settings", {
      p_team_id: teamId,
    });

  if (error) {
    throw new Error(
      `Unable to verify team academic term permissions: ${error.message}`
    );
  }

  return data === true;
}


// =========================================================
// CHECK TEAM SYNQ ACCESS
// =========================================================

export async function canAccessTeamTermSettings(
  teamId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .rpc("can_access_product", {
      p_team_id: teamId,
      p_product_slug: "synq",
    });

  if (error) {
    throw new Error(
      `Unable to verify team SynQ access: ${error.message}`
    );
  }

  return data === true;
}


// =========================================================
// GET WORKING ACADEMIC TERM
// =========================================================

export async function getWorkingAcademicTerm(
  teamId: string,
  organizationId: string,
  timezone: string
): Promise<WorkingAcademicTerm> {
  const canAccess =
    await canAccessTeamTermSettings(teamId);

  if (!canAccess) {
    throw new Error(
      "You do not have access to this team's academic term settings."
    );
  }

  const settings = await getTeamTermSettings(
    teamId,
    organizationId
  );

  let academicTerm: AcademicTerm | null = null;

  if (settings?.academicTermId) {
    academicTerm = await getAcademicTerm(
      organizationId,
      settings.academicTermId,
      timezone
    );
  }

  const state = getWorkingAcademicTermState(
    settings,
    academicTerm
  );

  return {
    teamId,
    organizationId,
    settings,
    academicTerm,
    state,
  };
}


// =========================================================
// GET AVAILABLE WORKING ACADEMIC TERMS
// =========================================================

export async function getAvailableWorkingAcademicTerms(
  organizationId: string,
  timezone: string
): Promise<AcademicTerm[]> {
  const academicTerms = await getAcademicTerms(
    organizationId,
    timezone
  );

  return academicTerms.filter(
    (term) => !term.isArchived
  );
}


// =========================================================
// GET COMPLETE WORKING TERM CONTEXT
// =========================================================

export async function getWorkingAcademicTermContext(
  teamId: string,
  organizationId: string,
  timezone: string
): Promise<WorkingAcademicTermContext> {
  const canAccess =
    await canAccessTeamTermSettings(teamId);

  if (!canAccess) {
    throw new Error(
      "You do not have access to this team's academic term settings."
    );
  }

  const [
    settings,
    academicTerms,
    canManage,
  ] = await Promise.all([
    getTeamTermSettings(
      teamId,
      organizationId
    ),

    getAcademicTerms(
      organizationId,
      timezone
    ),

    canManageTeamTermSettings(
      teamId
    ),
  ]);

  const academicTerm =
    settings?.academicTermId
      ? academicTerms.find(
          (term) =>
            term.id === settings.academicTermId
        ) ?? await getAcademicTerm(
          organizationId,
          settings.academicTermId,
          timezone
        )
      : null;

  const state = getWorkingAcademicTermState(
    settings,
    academicTerm
  );

  const workingTerm: WorkingAcademicTerm = {
    teamId,
    organizationId,
    settings,
    academicTerm,
    state,
  };

  const availableTerms = academicTerms.filter(
    (term) => !term.isArchived
  );

  return {
    workingTerm,

    availableTerms,

    permissions: {
      canView: true,
      canSelect: canManage,
      canChange: canManage,

      canClear:
        canManage &&
        Boolean(settings?.academicTermId),
    },
  };
}