"use client";

import {
  useId,
  useState,
  type ReactNode,
} from "react";

import {
  CalendarClock,
  Users,
} from "lucide-react";

type AvailabilityView =
  | "heatmap"
  | "directory";

type TeamAvailabilityTabsProps = {
  heatmap: ReactNode;
  directory: ReactNode;
  initialView?: AvailabilityView;
};

export function TeamAvailabilityTabs({
  heatmap,
  directory,
  initialView = "heatmap",
}: TeamAvailabilityTabsProps) {
  const [activeView, setActiveView] =
    useState<AvailabilityView>(initialView);

  const id = useId();

  return (
    <section className="min-w-0 space-y-5">

      <div className="rounded-xl border border-border bg-surface p-2 shadow-sm">

        <div
          role="group"
          aria-label="Availability view"
          className="grid grid-cols-2 gap-2"
        >

          <button
            type="button"
            aria-pressed={activeView === "heatmap"}
            aria-controls={`${id}-heatmap`}
            onClick={() => setActiveView("heatmap")}
            className={`
              flex items-center justify-center gap-2
              rounded-lg px-3 py-3 text-sm
              font-medium transition-colors
              ${
                activeView === "heatmap"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:bg-background hover:text-foreground"
              }
            `}
          >
            <CalendarClock className="h-4 w-4 shrink-0" />

            Team availability
          </button>

          <button
            type="button"
            aria-pressed={activeView === "directory"}
            aria-controls={`${id}-directory`}
            onClick={() => setActiveView("directory")}
            className={`
              flex items-center justify-center gap-2
              rounded-lg px-3 py-3 text-sm
              font-medium transition-colors
              ${
                activeView === "directory"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:bg-background hover:text-foreground"
              }
            `}
          >
            <Users className="h-4 w-4 shrink-0" />

            Athlete directory
          </button>

        </div>

      </div>

      <div
        id={`${id}-heatmap`}
        hidden={activeView !== "heatmap"}
        className="min-w-0"
      >
        {heatmap}
      </div>

      <div
        id={`${id}-directory`}
        hidden={activeView !== "directory"}
        className="min-w-0"
      >
        {directory}
      </div>

    </section>
  );
}