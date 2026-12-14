import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  LockKeyhole,
  Users,
} from "lucide-react";

import {
  formatAcademicTermDate,
  formatAcademicTermType,
  type AcademicTerm,
} from "@repo/supabase/types/academic-terms";

import {
  hasWorkingAcademicTerm,
  type WorkingAcademicTerm,
  type WorkingAcademicTermPermissions,
} from "@repo/supabase/types/team-term-settings";

import {
  AcademicTermStatusBadge,
} from "./academic-term-status-badge";

import {
  SelectWorkingTermDialog,
} from "./select-working-term-dialog";


// =========================================================
// PROPS
// =========================================================

type WorkingAcademicTermCardProps = {
  teamName: string;
  workingTerm: WorkingAcademicTerm;
  availableTerms: AcademicTerm[];
  permissions: WorkingAcademicTermPermissions;
};


// =========================================================
// COMPONENT
// =========================================================

export function WorkingAcademicTermCard({
  teamName,
  workingTerm,
  availableTerms,
  permissions,
}: WorkingAcademicTermCardProps) {

  const academicTerm =
    hasWorkingAcademicTerm(workingTerm)
      ? workingTerm.academicTerm
      : null;

  const currentAcademicTermId =
    workingTerm.settings?.academicTermId ??
    null;

  const isUnavailable =
    workingTerm.state === "unavailable";

  const canManage =
    currentAcademicTermId !== null
      ? permissions.canChange ||
        permissions.canClear
      : permissions.canSelect;


  return (
    <section
      className="
        overflow-hidden rounded-xl
        border border-border bg-surface
      "
    >

      {/* HEADER */}

      <div
        className="
          flex flex-col gap-3
          border-b border-border p-4
          sm:flex-row sm:items-center
          sm:justify-between sm:p-5
        "
      >
        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-primary-soft
              text-primary
            "
          >
            <CalendarRange className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h2
              className="
                font-semibold text-foreground
              "
            >
              Working Academic Term
            </h2>

            <div
              className="
                mt-1 flex items-center
                gap-1.5 text-xs text-muted
              "
            >
              <Users className="h-3.5 w-3.5" />

              <span>{teamName}</span>
            </div>
          </div>
        </div>

        {canManage && (
          <SelectWorkingTermDialog
            key={workingTerm.teamId}
            teamId={workingTerm.teamId}
            teamName={teamName}
            currentAcademicTermId={
              currentAcademicTermId
            }
            availableTerms={availableTerms}
          />
        )}

        {!canManage && (
          <div
            className="
              inline-flex items-center gap-1.5
              text-xs text-muted
            "
          >
            <LockKeyhole className="h-3.5 w-3.5" />
            Read-only access
          </div>
        )}
      </div>


      {/* CONTENT */}

      <div className="space-y-4 p-4 sm:p-5">

        {/* SELECTED TERM */}

        {academicTerm && (
          <div
            className="
              flex flex-wrap items-start
              justify-between gap-3
            "
          >
            <div className="min-w-0">

              <div
                className="
                  flex items-center gap-2
                  text-primary
                "
              >
                <CalendarCheck className="h-5 w-5" />

                <h3
                  className="
                    text-xl font-semibold
                    tracking-tight
                  "
                >
                  {academicTerm.name}
                </h3>
              </div>

              <p className="mt-1 text-sm text-muted">
                {formatAcademicTermDate(
                  academicTerm.startDate
                )}

                {" – "}

                {formatAcademicTermDate(
                  academicTerm.endDate
                )}
              </p>

              <p
                className="
                  mt-1 text-xs text-muted
                "
              >
                {formatAcademicTermType(
                  academicTerm.termType
                )}{" "}
                academic term
              </p>
            </div>

            <AcademicTermStatusBadge
              status={academicTerm.status}
            />
          </div>
        )}


        {/* NO SELECTION */}

        {!academicTerm && !isUnavailable && (
          <div
            className="
              flex items-start gap-3
              rounded-lg border border-dashed
              border-border bg-background p-4
            "
          >
            <CalendarDays
              className="
                mt-0.5 h-5 w-5 shrink-0
                text-muted
              "
            />

            <div>
              <h3
                className="
                  text-sm font-semibold
                  text-foreground
                "
              >
                No working academic term selected
              </h3>

              <p className="mt-1 text-sm text-muted">
                {canManage
                  ? "Select an academic term to begin managing your team's term-specific schedules."
                  : "An authorized staff member must select an academic term before term-specific scheduling becomes available."}
              </p>
            </div>
          </div>
        )}


        {/* UNAVAILABLE SELECTION */}

        {isUnavailable && (
          <div
            className="
              flex items-start gap-3
              rounded-lg border border-warning/30
              bg-warning/10 p-4
            "
          >
            <AlertCircle
              className="
                mt-0.5 h-5 w-5 shrink-0
                text-warning
              "
            />

            <div>
              <h3
                className="
                  text-sm font-semibold
                  text-warning
                "
              >
                Working academic term unavailable
              </h3>

              <p className="mt-1 text-sm text-muted">
                The team's selected academic term
                cannot currently be used.

                {" "}

                {canManage
                  ? "Select another academic term or clear the existing selection."
                  : "Contact an authorized staff member to resolve this selection."}
              </p>
            </div>
          </div>
        )}


        {/* INFORMATION */}

        <p className="text-xs leading-relaxed text-muted">
          The working academic term determines
          which term-specific class schedules,
          availability records, and practice
          schedules your team manages.

          {" "}

          Changing the working term does not
          modify the organization's academic
          calendar.
        </p>
      </div>
    </section>
  );
}