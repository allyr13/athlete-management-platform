import Link from "next/link";

import {
  AlertCircle,
  CalendarRange,
  ChevronRight,
} from "lucide-react";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import {
  hasWorkingAcademicTerm,
  type WorkingAcademicTerm,
} from "@repo/supabase/types/team-term-settings";

import {
  AcademicTermStatusBadge,
} from "../academic-terms/academic-term-status-badge";


// =========================================================
// PROPS
// =========================================================

type WorkspaceWorkingTermProps = {
  workingTerm: WorkingAcademicTerm;
  canManage: boolean;
};


// =========================================================
// COMPONENT
// =========================================================

export function WorkspaceWorkingTerm({
  workingTerm,
  canManage,
}: WorkspaceWorkingTermProps) {

  const academicTerm =
    hasWorkingAcademicTerm(workingTerm)
      ? workingTerm.academicTerm
      : null;

  const isUnavailable =
    workingTerm.state === "unavailable";

  const Icon = isUnavailable
    ? AlertCircle
    : CalendarRange;

  const actionLabel = academicTerm
    ? canManage
      ? "Change term"
      : "View term"
    : canManage
      ? "Select term"
      : "View terms";


  return (
    <div
      className="
        border-b border-border
        bg-surface
      "
    >
      <div
        className="
          flex min-h-14 items-center
          justify-between gap-3
          px-4 py-2 sm:px-6 lg:px-8
        "
      >

        {/* WORKING TERM INFORMATION */}

        <div
          className="
            flex min-w-0 items-center gap-3
          "
        >
          <div
            className={`
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-lg
              ${
                isUnavailable
                  ? "bg-warning/10 text-warning"
                  : "bg-primary-soft text-primary"
              }
            `}
          >
            <Icon className="h-4 w-4" />
          </div>

          <div className="min-w-0">

            <p className="text-xs text-muted">
              Working academic term
            </p>

            <div
              className="
                flex flex-wrap items-center
                gap-x-3 gap-y-1
              "
            >
              <span
                className={`
                  text-sm font-semibold
                  ${
                    isUnavailable
                      ? "text-warning"
                      : "text-foreground"
                  }
                `}
              >
                {academicTerm
                  ? academicTerm.name
                  : isUnavailable
                    ? "Working term unavailable"
                    : "No term selected"}
              </span>

              {academicTerm && (
                <span
                  className="
                    hidden text-xs text-muted
                    xl:inline
                  "
                >
                  {formatAcademicTermDate(
                    academicTerm.startDate
                  )}

                  {" – "}

                  {formatAcademicTermDate(
                    academicTerm.endDate
                  )}
                </span>
              )}

              {academicTerm && (
                <div className="hidden sm:block">
                  <AcademicTermStatusBadge
                    status={academicTerm.status}
                  />
                </div>
              )}
            </div>
          </div>
        </div>


        {/* ACADEMIC TERM NAVIGATION */}

        <Link
          href="/academic-terms"
          className="
            inline-flex shrink-0 items-center
            gap-1.5 rounded-lg px-2 py-2
            text-xs font-medium text-primary
            transition-colors
            hover:bg-primary-soft
            sm:px-3 sm:text-sm
          "
        >
          {actionLabel}

          <ChevronRight className="h-4 w-4" />
        </Link>

      </div>
    </div>
  );
}