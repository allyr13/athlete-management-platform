import {
  CalendarDays,
  CalendarPlus,
  Clock,
} from "lucide-react";

export function UpcomingPractices() {
  return (
    <section className="flex h-full flex-col rounded-2xl border border-border bg-surface shadow-sm">

      {/* Section header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
        <div>
          <h2 className="text-lg font-semibold">
            Upcoming practices
          </h2>

          <p className="mt-1 text-sm text-muted">
            Your upcoming team activities
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Scheduling coming soon"
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted opacity-60"
        >
          <CalendarDays className="h-4 w-4" />
          View schedule
        </button>
      </div>

      {/* Empty state */}
      <div className="flex min-h-72 flex-1 flex-col items-center justify-center px-6 py-10 text-center">

        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft">
          <CalendarPlus className="h-8 w-8 text-primary" />
        </div>

        <h3 className="mt-5 text-lg font-semibold">
          Scheduling coming soon
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Once scheduling is available, your upcoming
          practices, workouts, and team activities
          will appear here.
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-background px-3 py-1.5 text-xs text-muted">
          <Clock className="h-3.5 w-3.5" />
          Scheduling module in development
        </div>

      </div>
    </section>
  );
}