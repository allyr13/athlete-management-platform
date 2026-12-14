import { createClient } from "../server";

import {
  getAcademicTermStatus,
  getOrganizationLocalDate,
  isAcademicTermType,
  type AcademicTerm,
  type AcademicTermRow,
  type AcademicTermSummary,
} from "../types/academic-terms";

// =========================================================
// SELECT FIELDS
// =========================================================

const ACADEMIC_TERM_SELECT = `
  id,
  organization_id,
  name,
  term_type,
  start_date,
  end_date,
  description,
  is_archived,
  created_at,
  updated_at
` as const;

// =========================================================
// NORMALIZE DATABASE RECORD
// =========================================================

function normalizeAcademicTerm(
  row: AcademicTermRow,
  localDate: string
): AcademicTerm {
  if (!isAcademicTermType(row.term_type)) {
    throw new Error(
      `Invalid academic term type: ${row.term_type}`
    );
  }

  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    termType: row.term_type,
    startDate: row.start_date,
    endDate: row.end_date,
    description: row.description,
    isArchived: row.is_archived,

    status: getAcademicTermStatus(
      row.start_date,
      row.end_date,
      row.is_archived,
      localDate
    ),

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// =========================================================
// GET ORGANIZATION ACADEMIC TERMS
// =========================================================

export async function getAcademicTerms(
  organizationId: string,
  timezone: string
): Promise<AcademicTerm[]> {
  const supabase = await createClient();

  const localDate =
    getOrganizationLocalDate(timezone);

  const { data, error } = await supabase
    .schema("synq")
    .from("academic_terms")
    .select(ACADEMIC_TERM_SELECT)
    .eq("organization_id", organizationId)
    .order("start_date", {
      ascending: false,
    })
    .order("name", {
      ascending: true,
    })
    .order("id", {
      ascending: true,
    });

  if (error) {
    throw new Error(
      `Unable to retrieve academic terms: ${error.message}`
    );
  }

  return (data ?? []).map(
    (term) =>
      normalizeAcademicTerm(
        term,
        localDate
      )
  );
}

// =========================================================
// GET SINGLE ACADEMIC TERM
// =========================================================

export async function getAcademicTerm(
  organizationId: string,
  termId: string,
  timezone: string
): Promise<AcademicTerm | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .from("academic_terms")
    .select(ACADEMIC_TERM_SELECT)
    .eq("organization_id", organizationId)
    .eq("id", termId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to retrieve academic term: ${error.message}`
    );
  }

  if (!data) {
    return null;
  }

  return normalizeAcademicTerm(
    data,
    getOrganizationLocalDate(timezone)
  );
}

// =========================================================
// GET CURRENT ACADEMIC TERMS
// =========================================================

export async function getCurrentAcademicTerms(
  organizationId: string,
  timezone: string
): Promise<AcademicTerm[]> {
  const terms = await getAcademicTerms(
    organizationId,
    timezone
  );

  return terms.filter(
    (term) => term.status === "current"
  );
}

// =========================================================
// GET SELECTABLE ACADEMIC TERMS
// =========================================================

export async function getSelectableAcademicTerms(
  organizationId: string,
  timezone: string
): Promise<AcademicTerm[]> {
  const terms = await getAcademicTerms(
    organizationId,
    timezone
  );

  return terms.filter(
    (term) => !term.isArchived
  );
}

// =========================================================
// MANAGEMENT PERMISSIONS
// =========================================================

export async function canManageAcademicTerms(
  organizationId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .rpc("can_manage_academic_terms", {
      p_organization_id: organizationId,
    });

  if (error) {
    throw new Error(
      `Unable to verify academic term permissions: ${error.message}`
    );
  }

  return data === true;
}

// =========================================================
// ACADEMIC TERM SUMMARY
// =========================================================

export function getAcademicTermSummary(
  terms: AcademicTerm[]
): AcademicTermSummary {
  const summary: AcademicTermSummary = {
    total: terms.length,
    upcoming: 0,
    current: 0,
    completed: 0,
    archived: 0,
  };

  for (const term of terms) {
    summary[term.status] += 1;
  }

  return summary;
}