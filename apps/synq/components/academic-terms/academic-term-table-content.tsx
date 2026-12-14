import {
  CalendarDays,
} from "lucide-react";

import {
  formatAcademicTermDate,
  formatAcademicTermType,
  type AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  AcademicTermStatusBadge,
} from "./academic-term-status-badge";

import {
  EditAcademicTermDialog,
} from "./edit-academic-term-dialog";

import {
  ArchiveAcademicTermDialog,
} from "./archive-academic-term-dialog";

type AcademicTermTableContentProps = {
  terms: AcademicTerm[];
  organizationId: string;
  organizationName: string;
  canEdit: boolean;
};

// =========================================================
// ACADEMIC TERM IDENTITY
// =========================================================

function AcademicTermIdentity({
  term,
}: {
  term: AcademicTerm;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div
        className={`
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-lg
          ${
            term.isArchived
              ? "bg-muted/10 text-muted"
              : "bg-primary-soft text-primary"
          }
        `}
      >
        <CalendarDays className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <p className="break-words text-sm font-medium text-foreground">
          {term.name}
        </p>

        {term.description && (
          <p
            title={term.description}
            className="
              mt-1 line-clamp-2 max-w-sm
              break-words text-xs text-muted
            "
          >
            {term.description}
          </p>
        )}
      </div>
    </div>
  );
}

// =========================================================
// ACADEMIC TERM ACTIONS
// =========================================================

type AcademicTermActionsProps = {
  term: AcademicTerm;
  organizationId: string;
  organizationName: string;
};

function AcademicTermActions({
  term,
  organizationId,
  organizationName,
}: AcademicTermActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">

      {/* EDIT AVAILABLE ONLY WHEN UNARCHIVED */}

      {!term.isArchived && (
        <EditAcademicTermDialog
          term={term}
          organizationId={organizationId}
          organizationName={organizationName}
        />
      )}

      {/* ARCHIVE OR RESTORE */}

      <ArchiveAcademicTermDialog
        term={term}
        organizationId={organizationId}
        organizationName={organizationName}
      />
    </div>
  );
}

// =========================================================
// TABLE CONTENT
// =========================================================

export function AcademicTermTableContent({
  terms,
  organizationId,
  organizationName,
  canEdit,
}: AcademicTermTableContentProps) {
  return (
    <>
      {/* DESKTOP TABLE */}

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left">
          <thead className="border-b border-border bg-muted/5">
            <tr>
              <th
                scope="col"
                className="px-5 py-3 text-xs font-semibold text-muted"
              >
                Academic term
              </th>

              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-muted"
              >
                Type
              </th>

              <th
                scope="col"
                className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted"
              >
                Start date
              </th>

              <th
                scope="col"
                className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted"
              >
                End date
              </th>

              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-muted"
              >
                Status
              </th>

              {canEdit && (
                <th
                  scope="col"
                  className="px-5 py-3 text-xs font-semibold text-muted"
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {terms.map((term) => (
              <tr
                key={term.id}
                className="transition-colors hover:bg-muted/5"
              >
                <td className="px-5 py-4">
                  <AcademicTermIdentity
                    term={term}
                  />
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-sm text-muted">
                  {formatAcademicTermType(
                    term.termType
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-sm text-foreground">
                  {formatAcademicTermDate(
                    term.startDate
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-sm text-foreground">
                  {formatAcademicTermDate(
                    term.endDate
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-4">
                  <AcademicTermStatusBadge
                    status={term.status}
                  />
                </td>

                {canEdit && (
                  <td className="min-w-40 px-5 py-4">
                    <AcademicTermActions
                      term={term}
                      organizationId={organizationId}
                      organizationName={organizationName}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MOBILE AND TABLET CARDS */}

      <div className="divide-y divide-border lg:hidden">
        {terms.map((term) => (
          <article
            key={term.id}
            className="space-y-4 px-5 py-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <AcademicTermIdentity
                  term={term}
                />
              </div>

              <AcademicTermStatusBadge
                status={term.status}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/5 p-3">
              <div>
                <p className="text-xs text-muted">
                  Start date
                </p>

                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatAcademicTermDate(
                    term.startDate
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  End date
                </p>

                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatAcademicTermDate(
                    term.endDate
                  )}
                </p>
              </div>

              <div className="col-span-2">
                <p className="text-xs text-muted">
                  Term type
                </p>

                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatAcademicTermType(
                    term.termType
                  )}
                </p>
              </div>
            </div>

            {canEdit && (
              <div className="flex justify-end">
                <AcademicTermActions
                  term={term}
                  organizationId={organizationId}
                  organizationName={organizationName}
                />
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}