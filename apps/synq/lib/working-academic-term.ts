import "server-only";

import { cache } from "react";

import {
  getWorkingAcademicTermContext,
} from "@repo/supabase/queries/team-term-settings";

import {
  hasWorkingAcademicTerm,
} from "@repo/supabase/types/team-term-settings";

import {
  requireSynQWorkspace,
} from "./workspace";


// =========================================================
// GET SYNQ WORKING ACADEMIC TERM CONTEXT
// =========================================================

export const getSynQWorkingAcademicTerm = cache(
  async () => {
    const workspace =
      await requireSynQWorkspace();

    const {
      activeOrganization,
      activeTeam,
    } = workspace;

    const context =
      await getWorkingAcademicTermContext(
        activeTeam.id,
        activeOrganization.id,
        activeOrganization.timezone
      );

    return {
      ...context,

      organization: activeOrganization,

      team: activeTeam,
    };
  }
);


// =========================================================
// WORKING ACADEMIC TERM CONTEXT TYPE
// =========================================================

export type SynQWorkingAcademicTermContext =
  Awaited<
    ReturnType<
      typeof getSynQWorkingAcademicTerm
    >
  >;


// =========================================================
// GET SYNQ SCHEDULING WORKSPACE
// =========================================================

export const getSynQSchedulingWorkspace = cache(
  async () => {
    const [
      workspace,
      termContext,
    ] = await Promise.all([
      requireSynQWorkspace(),

      getSynQWorkingAcademicTerm(),
    ]);

    const { workingTerm } = termContext;

    const academicTerm =
      hasWorkingAcademicTerm(workingTerm)
        ? workingTerm.academicTerm
        : null;

    return {
      ...workspace,

      workingTerm,

      academicTerm,

      academicTermId:
        academicTerm?.id ?? null,

      availableAcademicTerms:
        termContext.availableTerms,

      workingTermPermissions:
        termContext.permissions,

      hasSelectedAcademicTerm:
        academicTerm !== null,
    };
  }
);


// =========================================================
// SCHEDULING WORKSPACE TYPE
// =========================================================

export type SynQSchedulingWorkspace =
  Awaited<
    ReturnType<
      typeof getSynQSchedulingWorkspace
    >
  >;