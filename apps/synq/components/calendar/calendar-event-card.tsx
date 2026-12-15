import {
  AlertTriangle,
} from "lucide-react";

import {
  formatClassTimeRange,
} from "@repo/supabase/types/class-schedules";

import type {
  PositionedCalendarEvent,
} from "../../lib/weekly-calendar";


// =========================================================
// TYPES
// =========================================================

export type CalendarEventColor =
  | "primary"
  | "secondary"
  | "blue"
  | "purple"
  | "teal"
  | "orange"
  | "rose";

type CalendarEventCardProps = {
  event: PositionedCalendarEvent;
  color?: CalendarEventColor;
};


// =========================================================
// COLOR STYLES
// =========================================================

const EVENT_COLOR_STYLES: Record<
  CalendarEventColor,
  string
> = {
  primary:
    "border-primary bg-primary text-primary-foreground",

  secondary:
    "border-secondary bg-secondary text-secondary-foreground",

  blue:
    "border-blue-700 bg-blue-600 text-white",

  purple:
    "border-purple-700 bg-purple-600 text-white",

  teal:
    "border-teal-700 bg-teal-600 text-white",

  orange:
    "border-orange-700 bg-orange-600 text-white",

  rose:
    "border-rose-700 bg-rose-600 text-white",
};


// =========================================================
// COMPONENT
// =========================================================

export function CalendarEventCard({
  event,
  color = "primary",
}: CalendarEventCardProps) {
  const duration =
    event.endMinute -
    event.startMinute;

  const timeRange =
    formatClassTimeRange(
      event.startTime,
      event.endTime
    );

  const displayTitle =
    event.subtitle ||
    event.title;

  const isCompact =
    duration < 45;

  const showLocation =
    duration >= 75 &&
    event.laneCount === 1;

  const tooltip = [
    event.title,

    event.subtitle,

    timeRange,

    event.location,

    event.hasOverlap
      ? "Overlapping calendar event"
      : null,
  ]
    .filter(Boolean)
    .join("\n");


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div
      role="group"
      aria-label={tooltip}
      title={tooltip}
      style={{
        top: `${event.topPercent}%`,

        height: `${event.heightPercent}%`,

        left: `${event.leftPercent}%`,

        width: `${event.widthPercent}%`,
      }}
      className="absolute z-10 overflow-hidden p-px"
    >
      <div
        className={[
          "relative flex h-full min-w-0 flex-col",
          "overflow-hidden rounded-md border",
          "px-1.5 py-1 shadow-sm",

          EVENT_COLOR_STYLES[color],

          event.hasOverlap
            ? "ring-2 ring-inset ring-warning"
            : "",
        ].join(" ")}
      >

        {/* EVENT TITLE */}

        <div className="flex min-w-0 items-center gap-1">
          <p className="min-w-0 flex-1 truncate text-[11px] font-semibold leading-tight">
            {displayTitle}
          </p>

          {event.hasOverlap && (
            <AlertTriangle
              aria-label="Overlapping event"
              className="size-3 shrink-0"
            />
          )}
        </div>


        {/* EVENT TIME */}

        {!isCompact && (
          <p className="mt-0.5 truncate text-[10px] leading-tight opacity-90">
            {timeRange}
          </p>
        )}


        {/* EVENT LOCATION */}

        {showLocation &&
          event.location && (
            <p className="mt-1 truncate text-[10px] leading-tight opacity-80">
              {event.location}
            </p>
          )}

      </div>
    </div>
  );
}