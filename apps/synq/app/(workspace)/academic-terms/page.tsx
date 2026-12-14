import type { Metadata } from "next";

import {
  Building2,
  Clock,
  LockKeyhole,
} from "lucide-react";

import {
  getSynQAcademicTerms,
} from "../../../lib/academic-terms";

import {
  getSynQWorkingAcademicTerm,
} from "../../../lib/working-academic-term";

import {
  AcademicTermOverview,
} from "../../../components/academic-terms/academic-term-overview";

import {
  AcademicTermTable,
} from "../../../components/academic-terms/academic-term-table";

import {
  AddAcademicTermDialog,
} from "../../../components/academic-terms/add-academic-term-dialog";

import {
  WorkingAcademicTermCard,
} from "../../../components/academic-terms/working-academic-term-card";


// =========================================================
// METADATA
// =========================================================

export const metadata: Metadata = {
  title: "Academic Terms | SynQ",

  description:
    "Manage organization-wide academic terms and team scheduling periods.",
};


// =========================================================
// PAGE
// =========================================================

export default async function AcademicTermsPage() {

  const [
    academicTermContext,
    workingTermContext,
  ] = await Promise.all([
    getSynQAcademicTerms(),

    getSynQWorkingAcademicTerm(),
  ]);

  const {
    terms,
    summary,
    organization,
    permissions,
  } = academicTermContext;


  return (
    <main
      className="
        mx-auto w-full max-w-400
        space-y-6 px-4 py-6
        sm:px-6 lg:px-8 lg:py-8
      "
    >

      {/* PAGE HEADER */}

      <div
        className="
          flex flex-col gap-3
          sm:flex-row sm:items-center
          sm:justify-between
        "
      >
        <div>
          <h1
            className="
              text-2xl font-semibold
              tracking-tight text-foreground
              sm:text-3xl
            "
          >
            Academic Terms
          </h1>

          <p className="mt-1 text-sm text-muted">
            Manage your organization's
            academic calendar and team
            scheduling context.
          </p>
        </div>

        {permissions.canCreate && (
          <AddAcademicTermDialog
            key={organization.id}
            organizationId={organization.id}
            organizationName={organization.name}
          />
        )}
      </div>


      {/* ORGANIZATION CONTEXT */}

      <div
        className="
          flex flex-wrap items-center
          gap-x-3 gap-y-2
          text-sm text-muted
        "
      >
        <Building2
          className="h-4 w-4 text-primary"
        />

        <span
          className="
            font-medium text-foreground
          "
        >
          {organization.name}
        </span>

        <span
          className="hidden sm:inline"
          aria-hidden="true"
        >
          |
        </span>

        <span>
          Organization-wide academic calendar
        </span>
      </div>


      {/* TEAM WORKING ACADEMIC TERM */}

      <WorkingAcademicTermCard
        key={workingTermContext.team.id}
        teamName={workingTermContext.team.name}
        workingTerm={workingTermContext.workingTerm}
        availableTerms={
          workingTermContext.availableTerms
        }
        permissions={
          workingTermContext.permissions
        }
      />


      {/* ORGANIZATION ACADEMIC TERMS */}

      <section className="space-y-4">

        <div>
          <h2
            className="
              text-lg font-semibold
              tracking-tight text-foreground
            "
          >
            Organization Academic Terms
          </h2>

          <p className="mt-1 text-sm text-muted">
            Academic terms shared across
            authorized teams within your
            organization.
          </p>
        </div>


        {/* READ-ONLY NOTICE */}

        {!permissions.canEdit && (
          <div
            className="
              flex items-start gap-2
              rounded-lg border border-border
              bg-surface p-3
              text-sm text-muted
            "
          >
            <LockKeyhole
              className="
                mt-0.5 h-4 w-4 shrink-0
              "
            />

            <span>
              Only organization owners and
              administrators can create,
              edit, archive, or restore
              academic terms.
            </span>
          </div>
        )}


        {/* OVERVIEW */}

        <AcademicTermOverview
          summary={summary}
        />


        {/* ACADEMIC TERM TABLE */}

        <AcademicTermTable
          key={organization.id}
          terms={terms}
          organizationId={organization.id}
          organizationName={organization.name}
          canCreate={permissions.canCreate}
          canEdit={permissions.canEdit}
        />

      </section>


      {/* PAGE FOOTER */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
          text-xs text-muted
        "
      >
        <span>
          Academic terms are shared across
          authorized teams in your organization.
        </span>

        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />

          <span>{organization.timezone}</span>
        </div>
      </div>

    </main>
  );
}