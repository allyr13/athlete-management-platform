import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";

import {
  getAcademicTerms,
  getAcademicTerm,
  getAcademicTermSummary,
  canManageAcademicTerms,
} from "@repo/supabase/queries/academic-terms";

import {
  getOrganizationLocalDate,
} from "@repo/supabase/types/academic-terms";

import {
  requireSynQWorkspace,
} from "./workspace";

// =========================================================
// ACADEMIC TERM WORKSPACE
// =========================================================

export const getSynQAcademicTerms = cache(
  async () => {
    const workspace =
      await requireSynQWorkspace();

    const {
      activeOrganization,
      activeTeam,
      permissions,
    } = workspace;

    const [
      terms,
      canManage,
    ] = await Promise.all([
      getAcademicTerms(
        activeOrganization.id,
        activeOrganization.timezone
      ),

      canManageAcademicTerms(
        activeOrganization.id
      ),
    ]);

    return {
      terms,

      summary:
        getAcademicTermSummary(terms),

      currentTerms: terms.filter(
        (term) =>
          term.status === "current"
      ),

      selectableTerms: terms.filter(
        (term) =>
          !term.isArchived
      ),

      organization: activeOrganization,

      team: activeTeam,

      localDate:
        getOrganizationLocalDate(
          activeOrganization.timezone
        ),

      permissions: {
        canView: permissions.canAccess,
        canCreate: canManage,
        canEdit: canManage,
        canArchive: canManage,
        canRestore: canManage,
      },
    };
  }
);

// =========================================================
// SINGLE ACADEMIC TERM WORKSPACE
// =========================================================

export const getSynQAcademicTerm = cache(
  async (termId: string) => {
    const workspace =
      await requireSynQWorkspace();

    const {
      activeOrganization,
      activeTeam,
      permissions,
    } = workspace;

    const [
      term,
      canManage,
    ] = await Promise.all([
      getAcademicTerm(
        activeOrganization.id,
        termId,
        activeOrganization.timezone
      ),

      canManageAcademicTerms(
        activeOrganization.id
      ),
    ]);

    if (!term) {
      notFound();
    }

    return {
      term,

      organization: activeOrganization,

      team: activeTeam,

      permissions: {
        canView: permissions.canAccess,

        canEdit:
          canManage &&
          !term.isArchived,

        canArchive:
          canManage &&
          !term.isArchived,

        canRestore:
          canManage &&
          term.isArchived,
      },
    };
  }
);

// =========================================================
// EXPORTED CONTEXT TYPES
// =========================================================

export type SynQAcademicTermsContext =
  Awaited<
    ReturnType<typeof getSynQAcademicTerms>
  >;

export type SynQAcademicTermContext =
  Awaited<
    ReturnType<typeof getSynQAcademicTerm>
  >;