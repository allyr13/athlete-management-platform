"use client";

import {
  useState,
  type ReactNode,
} from "react";

import {
  CalendarDays,
  GraduationCap,
} from "lucide-react";


// =========================================================
// TYPES
// =========================================================

type ClassScheduleView =
  | "calendar"
  | "courses";

type AthleteClassScheduleViewProps = {
  calendar: ReactNode;

  courses: ReactNode;

  initialView?: ClassScheduleView;
};


// =========================================================
// COMPONENT
// =========================================================

export function AthleteClassScheduleView({
  calendar,
  courses,
  initialView = "calendar",
}: AthleteClassScheduleViewProps) {

  const [view, setView] =
    useState<ClassScheduleView>(
      initialView
    );

  return (
    <div className="min-w-0 space-y-5">

      {/* VIEW SELECTOR */}

      <div
        role="group"
        aria-label="Class schedule display mode"
        className="inline-flex w-full items-center gap-1 rounded-xl border border-border bg-surface p-1 sm:w-auto"
      >

        <button
          type="button"
          aria-pressed={
            view === "calendar"
          }
          onClick={() =>
            setView("calendar")
          }
          className={[
            "inline-flex min-h-10 flex-1",
            "items-center justify-center gap-2",
            "rounded-lg px-4 py-2",
            "text-sm font-medium transition",
            "sm:flex-none",

            view === "calendar"
              ? "bg-primary text-primary-foreground"

              : "text-muted hover:bg-background hover:text-foreground",
          ].join(" ")}
        >

          <CalendarDays className="size-4 shrink-0" />

          Weekly calendar

        </button>

        <button
          type="button"
          aria-pressed={
            view === "courses"
          }
          onClick={() =>
            setView("courses")
          }
          className={[
            "inline-flex min-h-10 flex-1",
            "items-center justify-center gap-2",
            "rounded-lg px-4 py-2",
            "text-sm font-medium transition",
            "sm:flex-none",

            view === "courses"
              ? "bg-primary text-primary-foreground"

              : "text-muted hover:bg-background hover:text-foreground",
          ].join(" ")}
        >

          <GraduationCap className="size-4 shrink-0" />

          Academic courses

        </button>

      </div>


      {/* CALENDAR VIEW */}

      <div hidden={view !== "calendar"}>

        {calendar}

      </div>


      {/* COURSES VIEW */}

      <div hidden={view !== "courses"}>

        {courses}

      </div>

    </div>
  );
}