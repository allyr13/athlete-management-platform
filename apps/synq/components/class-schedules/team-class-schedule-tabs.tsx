"use client";

import {
  useState,
  useId,
} from "react";

import type {
  ReactNode,
} from "react";

import {
  Users,
  CalendarRange,
} from "lucide-react";


// =========================================================
// TYPES
// =========================================================

type TeamClassScheduleTab =
  | "athletes"
  | "commitments";

type TeamClassScheduleTabsProps = {
  athleteDirectory: ReactNode;
  academicCommitments: ReactNode;
};


// =========================================================
// TAB CONFIGURATION
// =========================================================

const TABS = [
  {
    id: "athletes",
    label: "Athlete schedules",
    icon: Users,
  },
  {
    id: "commitments",
    label: "Academic commitments",
    icon: CalendarRange,
  },
] as const;


// =========================================================
// COMPONENT
// =========================================================

export function TeamClassScheduleTabs({
  athleteDirectory,
  academicCommitments,
}: TeamClassScheduleTabsProps) {

  const id = useId();

  const [activeTab, setActiveTab] =
    useState<TeamClassScheduleTab>(
      "athletes"
    );

  return (
    <section className="min-w-0 space-y-6">

      {/* TAB NAVIGATION */}

      <div className="overflow-x-auto border-b border-border">

        <div
          role="group"
          aria-label="Class schedule views"
          className="flex min-w-max gap-6"
        >

          {TABS.map((tab) => {

            const Icon = tab.icon;

            const isActive =
              activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`${id}-${tab.id}-button`}
                type="button"
                aria-pressed={isActive}
                aria-controls={`${id}-${tab.id}-panel`}
                onClick={() =>
                  setActiveTab(tab.id)
                }
                className={[
                  "inline-flex items-center gap-2",
                  "whitespace-nowrap border-b-2",
                  "px-1 pb-3 pt-2 text-sm",
                  "font-medium transition-colors",
                  "focus-visible:outline-2",
                  "focus-visible:outline-primary",

                  isActive

                    ? "border-primary text-primary"

                    : "border-transparent text-muted hover:text-foreground",
                ].join(" ")}
              >

                <Icon className="size-4" />

                {tab.label}

              </button>
            );

          })}

        </div>

      </div>


      {/* ATHLETE DIRECTORY */}

      <div
        id={`${id}-athletes-panel`}
        role="region"
        aria-labelledby={`${id}-athletes-button`}
        hidden={activeTab !== "athletes"}
        className="min-w-0"
      >

        {athleteDirectory}

      </div>


      {/* ACADEMIC COMMITMENTS */}

      <div
        id={`${id}-commitments-panel`}
        role="region"
        aria-labelledby={`${id}-commitments-button`}
        hidden={activeTab !== "commitments"}
        className="min-w-0"
      >

        {academicCommitments}

      </div>

    </section>
  );
}