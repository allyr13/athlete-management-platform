import type {
  Database,
} from "../database.types";

import type {
  AcademicTerm,
} from "./academic-terms";

// =========================================================
// DATABASE TYPES
// =========================================================

export type TeamTermSettingsRow =
  Database["synq"]["Tables"]["team_term_settings"]["Row"];


// =========================================================
// NORMALIZED TEAM TERM SETTINGS
// =========================================================

export type TeamTermSettings = {
  teamId: string;
  organizationId: string;
  academicTermId: string | null;
  selectedBy: string | null;
  createdAt: string;
  updatedAt: string;
};


// =========================================================
// WORKING TERM SELECTION STATE
// =========================================================

export type WorkingAcademicTermState =
  | "unselected"
  | "selected"
  | "unavailable";


// =========================================================
// WORKING ACADEMIC TERM
// =========================================================

export type WorkingAcademicTerm = {
  teamId: string;
  organizationId: string;

  settings: TeamTermSettings | null;

  academicTerm: AcademicTerm | null;

  state: WorkingAcademicTermState;
};


// =========================================================
// WORKING TERM PERMISSIONS
// =========================================================

export type WorkingAcademicTermPermissions = {
  canView: boolean;
  canSelect: boolean;
  canChange: boolean;
  canClear: boolean;
};


// =========================================================
// WORKING TERM CONTEXT
// =========================================================

export type WorkingAcademicTermContext = {
  workingTerm: WorkingAcademicTerm;

  availableTerms: AcademicTerm[];

  permissions: WorkingAcademicTermPermissions;
};


// =========================================================
// MUTATION INPUT
// =========================================================

export type SetWorkingAcademicTermInput = {
  academicTermId: string | null;
};


// =========================================================
// NORMALIZATION
// =========================================================

export function normalizeTeamTermSettings(
  row: TeamTermSettingsRow
): TeamTermSettings {
  return {
    teamId: row.team_id,
    organizationId: row.organization_id,
    academicTermId: row.academic_term_id,
    selectedBy: row.selected_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


// =========================================================
// WORKING TERM STATE
// =========================================================

export function getWorkingAcademicTermState(
  settings: TeamTermSettings | null,
  academicTerm: AcademicTerm | null
): WorkingAcademicTermState {
  if (!settings?.academicTermId) {
    return "unselected";
  }

  if (
    !academicTerm ||
    academicTerm.id !== settings.academicTermId ||
    academicTerm.organizationId !==
      settings.organizationId ||
    academicTerm.isArchived
  ) {
    return "unavailable";
  }

  return "selected";
}


// =========================================================
// USABLE WORKING TERM
// =========================================================

export function hasWorkingAcademicTerm(
  workingTerm: WorkingAcademicTerm
): workingTerm is WorkingAcademicTerm & {
  state: "selected";
  academicTerm: AcademicTerm;
} {
  return (
    workingTerm.state === "selected" &&
    workingTerm.academicTerm !== null &&
    !workingTerm.academicTerm.isArchived
  );
}


// =========================================================
// STATE LABELS
// =========================================================

export function formatWorkingAcademicTermState(
  state: WorkingAcademicTermState
): string {
  switch (state) {
    case "selected":
      return "Working term selected";

    case "unavailable":
      return "Working term unavailable";

    case "unselected":
      return "No working term selected";
  }
}