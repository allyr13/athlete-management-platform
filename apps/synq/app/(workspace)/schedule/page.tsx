import Link from "next/link";

import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  Clock,
  Layers,
  ShieldCheck,
  Users,
  ArrowRight,
  CalendarClock,
} from "lucide-react";

import {
  formatScheduledEventDuration,
} from "@repo/supabase/types/scheduled-events";

import {
  getSynQScheduledEvents,
} from "../../../lib/scheduled-events";

import {
  formatCalendarWeekRange,
} from "../../../lib/weekly-calendar";

import {
  ScheduledEventCalendar,
} from "../../../components/schedule/scheduled-event-calendar";


// =========================================================
// PAGE METADATA
// =========================================================

export const metadata = {
  title: "Schedule | SynQ",
};


// =========================================================
// PAGE PROPS
// =========================================================

type SchedulePageProps = {
  searchParams: Promise<{
    date?: string | string[];
  }>;
};


// =========================================================
// SUMMARY CARD
// =========================================================

function ScheduleSummaryCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof CalendarDays;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">
            {label}
          </p>

          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            {value}
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>

      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}


// =========================================================
// SCHEDULE PAGE
// =========================================================

export default async function SchedulePage({
  searchParams,
}: SchedulePageProps) {
  const params = await searchParams;

  const referenceDate =
    typeof params.date === "string"
      ? params.date
      : undefined;


  // =======================================================
  // RETRIEVE SCHEDULE CONTEXT
  // =======================================================

  const context =
    await getSynQScheduledEvents(
      referenceDate
    );

  const {
    organization,
    team,
    academicTerm,
    localDate,
    week,
    groups,
    activeGroups,
    schedulableGroups,
    currentRoster,
    events,
    summary,
    permissions,
    eventsWithoutParticipants,
    eventsWithInactiveGroups,
    eventsWithUnresolvedGroups,
  } = context;


  // =======================================================
  // WEEKLY SUMMARY
  // =======================================================

  const scheduledGroupIds = new Set(
    events.flatMap(
      (event) => event.practiceGroupIds
    )
  );

  const participantCoverage =
    currentRoster.length > 0
      ? Math.round(
          (
            summary.uniqueAthletes /
            currentRoster.length
          ) * 100
        )
      : 0;

  const hasScheduleWarnings =
    eventsWithoutParticipants.length > 0 ||
    eventsWithInactiveGroups.length > 0 ||
    eventsWithUnresolvedGroups.length > 0;

  const weekLabel =
    formatCalendarWeekRange(
      week.startDate,
      week.endDate
    );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main className="mx-auto w-full min-w-0 max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      {/* ===============================================
          PAGE HEADER
      =============================================== */}

      <header className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
            <CalendarRange className="h-4 w-4" />

            <span>
              Team scheduling
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Schedule
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Create and manage practices, individual
            sessions, bullpens, lifts, meetings,
            games, and other team activities.
          </p>

          <p className="mt-2 text-xs text-muted">
            {team.name} · {organization.name}
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-2">

          <Link
            href="/availability"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            <CalendarClock className="h-4 w-4" />

            View availability
          </Link>

          <Link
            href="/practice-groups"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            <Layers className="h-4 w-4" />

            Practice groups
          </Link>

        </div>

      </header>


      {/* ===============================================
          READ-ONLY NOTICE
      =============================================== */}

      {!permissions.canManage && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">

          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted" />

          <div>
            <p className="text-sm font-medium text-foreground">
              Read-only schedule access
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              You can view the team schedule, but
              your current permissions do not allow
              you to create, edit, or delete events.
            </p>
          </div>

        </div>
      )}


      {/* ===============================================
          WEEKLY SUMMARY
      =============================================== */}

      <section className="space-y-3">

        <div className="flex flex-wrap items-center justify-between gap-2">

          <h2 className="text-sm font-semibold text-foreground">
            Weekly overview
          </h2>

          <span className="text-xs text-muted">
            {weekLabel}
          </span>

        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <ScheduleSummaryCard
            label="Scheduled events"
            value={summary.totalEvents}
            description={
              `${summary.totalPracticeEvents} practices scheduled this week`
            }
            icon={CalendarDays}
          />

          <ScheduleSummaryCard
            label="Scheduled time"
            value={
              formatScheduledEventDuration(
                summary.totalScheduledMinutes
              )
            }
            description="Combined duration of all scheduled events"
            icon={Clock}
          />

          <ScheduleSummaryCard
            label="Participating athletes"
            value={
              `${summary.uniqueAthletes}/${currentRoster.length}`
            }
            description={
              `${participantCoverage}% of the current roster included this week`
            }
            icon={Users}
          />

          <ScheduleSummaryCard
            label="Scheduled groups"
            value={scheduledGroupIds.size}
            description={
              `${activeGroups.length} active practice groups available`
            }
            icon={Layers}
          />

        </div>

      </section>


      {/* ===============================================
          PRACTICE GROUP REQUIREMENTS
      =============================================== */}

      {activeGroups.length === 0 &&
        permissions.canManage && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-warning/30 bg-warning/5 p-5">

            <div className="flex min-w-0 items-start gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
                <Layers className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Practice groups required
                </h2>

                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
                  Create or activate at least one
                  practice group before scheduling
                  team activities.
                </p>
              </div>

            </div>

            <Link
              href="/practice-groups"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Manage practice groups

              <ArrowRight className="h-4 w-4" />
            </Link>

          </section>
        )}


      {/* ===============================================
          EMPTY GROUP NOTICE
      =============================================== */}

      {activeGroups.length > 0 &&
        schedulableGroups.length === 0 &&
        permissions.canManage && (
          <section className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4">

            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <div>
              <p className="text-sm font-medium text-foreground">
                No practice groups contain athletes
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                Events can still be created, but
                participant counts will remain empty
                until athletes are assigned to their
                practice groups.
              </p>

              <Link
                href="/practice-groups"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Review practice group membership

                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

          </section>
        )}


      {/* ===============================================
          SCHEDULE WARNINGS
      =============================================== */}

      {hasScheduleWarnings && (
        <section className="rounded-xl border border-warning/30 bg-warning/5 p-4">

          <div className="flex items-start gap-3">

            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <div className="min-w-0 flex-1">

              <h2 className="text-sm font-semibold text-foreground">
                Schedule requires attention
              </h2>

              <div className="mt-2 space-y-1.5 text-sm text-muted">

                {eventsWithoutParticipants.length > 0 && (
                  <p>
                    {eventsWithoutParticipants.length}{" "}
                    {eventsWithoutParticipants.length === 1
                      ? "event has"
                      : "events have"}{" "}
                    no participating athletes.
                  </p>
                )}

                {eventsWithInactiveGroups.length > 0 && (
                  <p>
                    {eventsWithInactiveGroups.length}{" "}
                    {eventsWithInactiveGroups.length === 1
                      ? "event includes"
                      : "events include"}{" "}
                    inactive practice groups.
                  </p>
                )}

                {eventsWithUnresolvedGroups.length > 0 && (
                  <p>
                    {eventsWithUnresolvedGroups.length}{" "}
                    {eventsWithUnresolvedGroups.length === 1
                      ? "event references"
                      : "events reference"}{" "}
                    unavailable practice groups.
                  </p>
                )}

              </div>

              <p className="mt-2 text-xs text-muted">
                Select the affected events in the
                calendar to review their assignments.
              </p>

            </div>

          </div>

        </section>
      )}


      {/* ===============================================
          WEEKLY SCHEDULING CALENDAR
      =============================================== */}

      <ScheduledEventCalendar
        key={team.id}
        teamId={team.id}
        teamName={team.name}
        events={events}
        groups={groups}
        week={week}
        today={localDate}
        timezone={organization.timezone}
        canManage={permissions.canManage}
      />


      {/* ===============================================
          SCHEDULING INFORMATION
      =============================================== */}

      <section className="rounded-xl border border-border bg-surface p-5">

        <div className="flex items-start gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CalendarClock className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">

            <h2 className="text-sm font-semibold text-foreground">
              Manual scheduling
            </h2>

            <p className="mt-1 text-sm leading-relaxed text-muted">
              Scheduled events are independent of
              academic term boundaries. You can
              schedule activities throughout the year.
            </p>

            <p className="mt-2 text-xs leading-relaxed text-muted">
              Participant counts reflect current
              practice group membership. Academic
              conflicts, athlete availability conflicts,
              and overlapping participant conflicts
              are not automatically checked yet.
            </p>

            {academicTerm && (
              <p className="mt-3 text-xs text-muted">
                Working academic term:{" "}

                <span className="font-medium text-foreground">
                  {academicTerm.name}
                </span>
              </p>
            )}

          </div>

        </div>

      </section>


      {/* ===============================================
          PAGE FOOTER
      =============================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">

        <p className="text-xs text-muted">
          {team.name} · {organization.name}
        </p>

        <p className="text-xs text-muted">
          All event times use {organization.timezone}.
        </p>

      </footer>

    </main>
  );
}