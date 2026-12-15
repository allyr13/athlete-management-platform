import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  Info,
  SlidersHorizontal,
} from "lucide-react";

import {
  CLASS_WEEKDAYS,
  formatClassTimeRange,
} from "@repo/supabase/types/class-schedules";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import type {
  AthleteAvailability,
  AvailabilityType,
} from "@repo/supabase/types/athlete-availability";

import {
  EditAvailabilityDialog,
} from "./edit-availability-dialog";

import {
  ToggleAvailabilityDialog,
} from "./toggle-availability-dialog";

import {
  DeleteAvailabilityDialog,
} from "./delete-availability-dialog";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AthleteAvailabilityCardProps = {
  availability: AthleteAvailability;
  teamId: string;
  athleteName: string;
  today: string;

  academicTerm?: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;

  canEdit: boolean;
  canToggle: boolean;
  canDelete: boolean;
};


// =========================================================
// AVAILABILITY TYPE CONFIGURATION
// =========================================================

const AVAILABILITY_TYPE_CONFIG = {

  unavailable: {
    label: "Unavailable",
    constraint: "Hard constraint",
    icon: Ban,
    iconClassName: "bg-danger/10 text-danger",
    badgeClassName: "bg-danger/10 text-danger",
  },

  preferred: {
    label: "Preferred",
    constraint: "Soft constraint",
    icon: CheckCircle2,
    iconClassName: "bg-success/10 text-success",
    badgeClassName: "bg-success/10 text-success",
  },

  avoid: {
    label: "Avoid",
    constraint: "Soft constraint",
    icon: AlertTriangle,
    iconClassName: "bg-warning/10 text-warning",
    badgeClassName: "bg-warning/10 text-warning",
  },

} satisfies Record<
  AvailabilityType,
  {
    label: string;
    constraint: string;
    icon: typeof Ban;
    iconClassName: string;
    badgeClassName: string;
  }
>;


// =========================================================
// PRIORITY LABELS
// =========================================================

const PRIORITY_LABELS: Record<number, string> = {
  1: "Very low",
  2: "Low",
  3: "Normal",
  4: "High",
  5: "Very high",
};


// =========================================================
// EFFECTIVE DATE STATUS
// =========================================================

type EffectiveDateStatus =
  | "upcoming"
  | "current"
  | "expired";

function getEffectiveDateStatus(
  availability: AthleteAvailability,
  today: string
): EffectiveDateStatus {

  if (today < availability.effectiveStartDate) {
    return "upcoming";
  }

  if (today > availability.effectiveEndDate) {
    return "expired";
  }

  return "current";

}

const DATE_STATUS_CONFIG = {

  upcoming: {
    label: "Upcoming",
    className: "bg-info/10 text-info",
  },

  current: {
    label: "Within date range",
    className: "bg-primary/10 text-primary",
  },

  expired: {
    label: "Expired",
    className: "bg-background text-muted",
  },

} satisfies Record<
  EffectiveDateStatus,
  {
    label: string;
    className: string;
  }
>;


// =========================================================
// RECURRENCE DISPLAY
// =========================================================

function getRecurrenceLabel(
  availability: AthleteAvailability
): string {

  switch (availability.recurrenceType) {

    case "one_time":
      return "One time";

    case "daily":
      return "Every day";

    case "weekly": {

      const weekday = CLASS_WEEKDAYS.find(
        (day) =>
          day.value === availability.dayOfWeek
      );

      return weekday
        ? `Every ${weekday.label}`
        : "Weekly";

    }

  }

}


// =========================================================
// TIME DISPLAY
// =========================================================

function getTimeLabel(
  availability: AthleteAvailability
): string {

  if (availability.isAllDay) {
    return "All day";
  }

  if (
    availability.startTime === null ||
    availability.endTime === null
  ) {
    return "Time unavailable";
  }

  return formatClassTimeRange(
    availability.startTime,
    availability.endTime
  );

}


// =========================================================
// EFFECTIVE DATE DISPLAY
// =========================================================

function getEffectiveDateLabel(
  availability: AthleteAvailability
): string {

  const startDate = formatAcademicTermDate(
    availability.effectiveStartDate
  );

  if (
    availability.effectiveStartDate ===
    availability.effectiveEndDate
  ) {
    return startDate;
  }

  const endDate = formatAcademicTermDate(
    availability.effectiveEndDate
  );

  return `${startDate} – ${endDate}`;

}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function AthleteAvailabilityCard({
  availability,
  teamId,
  athleteName,
  today,
  academicTerm = null,
  canEdit,
  canToggle,
  canDelete,
}: AthleteAvailabilityCardProps) {

  const typeConfig =
    AVAILABILITY_TYPE_CONFIG[
      availability.availabilityType
    ];

  const TypeIcon = typeConfig.icon;

  const effectiveDateStatus =
    getEffectiveDateStatus(
      availability,
      today
    );

  const dateStatusConfig =
    DATE_STATUS_CONFIG[effectiveDateStatus];

  const recurrenceLabel =
    getRecurrenceLabel(availability);

  const timeLabel =
    getTimeLabel(availability);

  const effectiveDateLabel =
    getEffectiveDateLabel(availability);

  const isUnavailable =
    availability.availabilityType ===
    "unavailable";

  const hasManagementActions =
    canEdit || canToggle || canDelete;


  return (

    <article className={`
      min-w-0 rounded-xl border
      border-border bg-surface
      shadow-sm transition-colors
      ${
        availability.isActive
          ? ""
          : "border-dashed"
      }
    `}>

      {/* ============================================= */}
      {/* CARD HEADER */}
      {/* ============================================= */}

      <header className="
        flex flex-wrap items-start
        justify-between gap-3 p-4 sm:p-5
      ">

        <div className="flex min-w-0 flex-1 items-start gap-3">

          <div className={`
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl
            ${typeConfig.iconClassName}
          `}>

            <TypeIcon className="h-5 w-5" />

          </div>

          <div className="min-w-0 flex-1">

            <h3 className="
              break-words text-base
              font-semibold text-foreground
            ">

              {availability.title}

            </h3>

            <div className="
              mt-2 flex flex-wrap
              items-center gap-2
            ">

              <span className={`
                inline-flex items-center
                rounded-full px-2.5 py-1
                text-xs font-medium
                ${typeConfig.badgeClassName}
              `}>

                {typeConfig.label}

              </span>

              <span className="
                text-xs text-muted
              ">

                {typeConfig.constraint}

              </span>

            </div>

          </div>

        </div>


        {/* ENABLED STATUS */}

        <span className={`
          inline-flex shrink-0 items-center
          gap-1.5 rounded-full px-2.5 py-1
          text-xs font-medium
          ${
            availability.isActive
              ? "bg-success/10 text-success"
              : "bg-background text-muted"
          }
        `}>

          <span className={`
            h-1.5 w-1.5 rounded-full
            ${
              availability.isActive
                ? "bg-success"
                : "bg-muted"
            }
          `} />

          {availability.isActive
            ? "Enabled"
            : "Disabled"}

        </span>

      </header>


      {/* ============================================= */}
      {/* RULE DETAILS */}
      {/* ============================================= */}

      <div className="
        space-y-4 px-4 pb-4
        sm:px-5 sm:pb-5
      ">

        <div className="
          grid grid-cols-1 gap-4
          rounded-xl border border-border
          bg-background p-4
          sm:grid-cols-2
        ">

          {/* RECURRENCE */}

          <div className="flex items-start gap-2.5">

            <CalendarRange className="
              mt-0.5 h-4 w-4 shrink-0
              text-muted
            " />

            <div className="min-w-0">

              <p className="text-xs text-muted">
                Recurrence
              </p>

              <p className="
                mt-1 text-sm font-medium
                text-foreground
              ">

                {recurrenceLabel}

              </p>

            </div>

          </div>


          {/* TIME WINDOW */}

          <div className="flex items-start gap-2.5">

            <Clock className="
              mt-0.5 h-4 w-4 shrink-0
              text-muted
            " />

            <div className="min-w-0">

              <p className="text-xs text-muted">
                Time window
              </p>

              <p className="
                mt-1 text-sm font-medium
                text-foreground
              ">

                {timeLabel}

              </p>

            </div>

          </div>


          {/* EFFECTIVE DATES */}

          <div className="
            flex items-start gap-2.5
            sm:col-span-2
          ">

            <CalendarDays className="
              mt-0.5 h-4 w-4 shrink-0
              text-muted
            " />

            <div className="min-w-0">

              <p className="text-xs text-muted">
                Effective dates
              </p>

              <p className="
                mt-1 text-sm font-medium
                text-foreground
              ">

                {effectiveDateLabel}

              </p>

              <span className={`
                mt-2 inline-flex rounded-full
                px-2.5 py-1 text-xs font-medium
                ${dateStatusConfig.className}
              `}>

                {dateStatusConfig.label}

              </span>

            </div>

          </div>


          {/* PREFERENCE PRIORITY */}

          {!isUnavailable && (

            <div className="
              flex items-start gap-2.5
              sm:col-span-2
            ">

              <SlidersHorizontal className="
                mt-0.5 h-4 w-4 shrink-0
                text-muted
              " />

              <div className="min-w-0">

                <p className="text-xs text-muted">
                  Preference priority
                </p>

                <div className="
                  mt-1 flex flex-wrap
                  items-center gap-2
                ">

                  <p className="
                    text-sm font-medium
                    text-foreground
                  ">

                    {availability.priority}/5

                    {" — "}

                    {PRIORITY_LABELS[
                      availability.priority
                    ] ?? "Unknown"}

                  </p>

                  <div
                    aria-hidden="true"
                    className="flex items-center gap-1"
                  >

                    {Array.from(
                      { length: 5 },
                      (_, index) => (

                        <span
                          key={index}
                          className={`
                            h-2 w-4 rounded-sm
                            ${
                              index <
                              availability.priority

                                ? "bg-primary"

                                : "bg-border"
                            }
                          `}
                        />

                      )
                    )}

                  </div>

                </div>

              </div>

            </div>

          )}

        </div>


        {/* DESCRIPTION */}

        {availability.description && (

          <div>

            <p className="
              text-xs font-medium text-muted
            ">

              Description

            </p>

            <p className="
              mt-1 whitespace-pre-wrap
              break-words text-sm
              leading-relaxed text-foreground
            ">

              {availability.description}

            </p>

          </div>

        )}


        {/* DISABLED RULE NOTICE */}

        {!availability.isActive && (

          <div className="
            flex items-start gap-2
            rounded-lg border border-border
            bg-background p-3
          ">

            <Info className="
              mt-0.5 h-4 w-4 shrink-0
              text-muted
            " />

            <p className="text-xs text-muted">

              This rule is disabled and will not
              be considered during scheduling.
              Its configuration has been preserved.

            </p>

          </div>

        )}


        {/* EXPIRED RULE NOTICE */}

        {availability.isActive &&
          effectiveDateStatus === "expired" && (

            <div className="
              flex items-start gap-2
              rounded-lg border border-border
              bg-background p-3
            ">

              <Info className="
                mt-0.5 h-4 w-4 shrink-0
                text-muted
              " />

              <p className="text-xs text-muted">

                This rule is enabled, but its
                effective date range has ended.
                It will not affect future dates
                unless its configuration is updated.

              </p>

            </div>

          )}

      </div>


      {/* ============================================= */}
      {/* MANAGEMENT ACTIONS */}
      {/* ============================================= */}

      {hasManagementActions && (

        <footer className="
          flex flex-wrap items-center gap-2
          border-t border-border
          px-4 py-3 sm:px-5
        ">

          {canEdit && (

            <EditAvailabilityDialog
              availability={availability}
              teamId={teamId}
              athleteName={athleteName}
              academicTerm={academicTerm}
            />

          )}

          {canToggle && (

            <ToggleAvailabilityDialog
              availability={availability}
              teamId={teamId}
              athleteName={athleteName}
            />

          )}

          {canDelete && (

            <DeleteAvailabilityDialog
              availability={availability}
              teamId={teamId}
              athleteName={athleteName}
            />

          )}

        </footer>

      )}

    </article>

  );

}