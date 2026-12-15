import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  PowerOff,
  SlidersHorizontal,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import type {
  AthleteAvailability,
} from "@repo/supabase/types/athlete-availability";


// =========================================================
// COMPONENT PROPS
// =========================================================

type AthleteAvailabilityOverviewProps = {
  availability: AthleteAvailability[];
  today: string;
};


// =========================================================
// OVERVIEW SUMMARY
// =========================================================

type AvailabilityOverviewSummary = {
  totalRules: number;

  enabledRules: number;

  disabledRules: number;

  unavailableRules: number;

  preferredRules: number;

  avoidRules: number;

  preferenceRules: number;

  currentRules: number;

  upcomingRules: number;

  expiredRules: number;

  allDayRules: number;

  timedRules: number;

  oneTimeRules: number;

  weeklyRules: number;

  dailyRules: number;
};


// =========================================================
// STAT CARD PROPS
// =========================================================

type AvailabilityStatCardProps = {
  label: string;
  value: number;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};


// =========================================================
// CALCULATE OVERVIEW SUMMARY
// =========================================================

function getOverviewSummary(
  availability: AthleteAvailability[],
  today: string
): AvailabilityOverviewSummary {

  const summary: AvailabilityOverviewSummary = {

    totalRules: availability.length,

    enabledRules: 0,

    disabledRules: 0,

    unavailableRules: 0,

    preferredRules: 0,

    avoidRules: 0,

    preferenceRules: 0,

    currentRules: 0,

    upcomingRules: 0,

    expiredRules: 0,

    allDayRules: 0,

    timedRules: 0,

    oneTimeRules: 0,

    weeklyRules: 0,

    dailyRules: 0,

  };


  for (const rule of availability) {

    // Disabled rules are retained in the total,
    // but excluded from enabled-rule breakdowns.

    if (!rule.isActive) {

      summary.disabledRules += 1;

      continue;

    }

    summary.enabledRules += 1;


    // AVAILABILITY TYPE

    switch (rule.availabilityType) {

      case "unavailable":

        summary.unavailableRules += 1;

        break;

      case "preferred":

        summary.preferredRules += 1;

        summary.preferenceRules += 1;

        break;

      case "avoid":

        summary.avoidRules += 1;

        summary.preferenceRules += 1;

        break;

    }


    // EFFECTIVE DATE STATUS

    if (today < rule.effectiveStartDate) {

      summary.upcomingRules += 1;

    } else if (today > rule.effectiveEndDate) {

      summary.expiredRules += 1;

    } else {

      summary.currentRules += 1;

    }


    // TIME CONFIGURATION

    if (rule.isAllDay) {

      summary.allDayRules += 1;

    } else {

      summary.timedRules += 1;

    }


    // RECURRENCE TYPE

    switch (rule.recurrenceType) {

      case "one_time":

        summary.oneTimeRules += 1;

        break;

      case "weekly":

        summary.weeklyRules += 1;

        break;

      case "daily":

        summary.dailyRules += 1;

        break;

    }

  }

  return summary;

}


// =========================================================
// STAT CARD
// =========================================================

function AvailabilityStatCard({
  label,
  value,
  description,
  icon: Icon,
  iconClassName,
}: AvailabilityStatCardProps) {

  return (

    <div className="
      min-w-0 rounded-xl border
      border-border bg-surface
      p-4 shadow-sm
    ">

      <div className="
        flex items-start
        justify-between gap-3
      ">

        <p className="
          text-sm font-medium text-muted
        ">

          {label}

        </p>

        <div className={`
          flex h-9 w-9 shrink-0
          items-center justify-center
          rounded-lg
          ${iconClassName}
        `}>

          <Icon className="h-4 w-4" />

        </div>

      </div>

      <p className="
        mt-2 text-3xl font-semibold
        tabular-nums text-foreground
      ">

        {value}

      </p>

      <p className="
        mt-1 text-xs leading-relaxed
        text-muted
      ">

        {description}

      </p>

    </div>

  );

}


// =========================================================
// BREAKDOWN ITEM
// =========================================================

function BreakdownItem({
  label,
  value,
  total,
  barClassName,
}: {
  label: string;
  value: number;
  total: number;
  barClassName: string;
}) {

  const percentage =
    total > 0
      ? (value / total) * 100
      : 0;

  return (

    <div className="space-y-2">

      <div className="
        flex items-center
        justify-between gap-3
      ">

        <span className="text-sm text-muted">

          {label}

        </span>

        <span className="
          text-sm font-semibold
          tabular-nums text-foreground
        ">

          {value}

        </span>

      </div>

      <div
        aria-hidden="true"
        className="
          h-2 overflow-hidden
          rounded-full bg-background
        "
      >

        <div
          className={`
            h-full rounded-full
            ${barClassName}
          `}
          style={{
            width: `${percentage}%`,
          }}
        />

      </div>

    </div>

  );

}


// =========================================================
// MAIN COMPONENT
// =========================================================

export function AthleteAvailabilityOverview({
  availability,
  today,
}: AthleteAvailabilityOverviewProps) {

  const summary =
    getOverviewSummary(
      availability,
      today
    );

  const enabledPercentage =
    summary.totalRules > 0

      ? Math.round(
          (
            summary.enabledRules /
            summary.totalRules
          ) * 100
        )

      : 0;


  return (

    <section className="space-y-4">

      {/* ============================================= */}
      {/* PRIMARY STATISTICS */}
      {/* ============================================= */}

      <div className="
        grid grid-cols-2 gap-3
        xl:grid-cols-4
      ">

        <AvailabilityStatCard
          label="Total rules"
          value={summary.totalRules}
          description="All saved availability rules"
          icon={CalendarDays}
          iconClassName="bg-primary/10 text-primary"
        />

        <AvailabilityStatCard
          label="Enabled rules"
          value={summary.enabledRules}
          description="Enabled across all effective dates"
          icon={CheckCircle2}
          iconClassName="bg-success/10 text-success"
        />

        <AvailabilityStatCard
          label="Unavailable"
          value={summary.unavailableRules}
          description="Enabled hard scheduling constraints"
          icon={Ban}
          iconClassName="bg-danger/10 text-danger"
        />

        <AvailabilityStatCard
          label="Preferences"
          value={summary.preferenceRules}
          description="Enabled preferred and avoid rules"
          icon={SlidersHorizontal}
          iconClassName="bg-warning/10 text-warning"
        />

      </div>


      {/* ============================================= */}
      {/* DETAILED BREAKDOWNS */}
      {/* ============================================= */}

      {summary.totalRules > 0 && (

        <div className="
          grid gap-4
          lg:grid-cols-2
        ">

          {/* RULE STATUS */}

          <div className="
            space-y-4 rounded-xl
            border border-border
            bg-surface p-5 shadow-sm
          ">

            <div className="flex items-center gap-2">

              <CheckCircle2 className="
                h-4 w-4 text-primary
              " />

              <h3 className="
                text-sm font-semibold
                text-foreground
              ">

                Rule status

              </h3>

            </div>

            <div className="
              flex items-end
              justify-between gap-3
            ">

              <div>

                <p className="
                  text-2xl font-semibold
                  tabular-nums text-foreground
                ">

                  {enabledPercentage}%

                </p>

                <p className="
                  mt-1 text-xs text-muted
                ">

                  Of saved rules are enabled

                </p>

              </div>

              <p className="text-xs text-muted">

                {summary.enabledRules}

                {" of "}

                {summary.totalRules}

              </p>

            </div>

            <div className="
              h-2.5 overflow-hidden
              rounded-full bg-background
            ">

              <div
                aria-hidden="true"
                className="
                  h-full rounded-full bg-primary
                "
                style={{
                  width: `${enabledPercentage}%`,
                }}
              />

            </div>

            <div className="
              grid grid-cols-2 gap-3
              border-t border-border pt-4
            ">

              <div className="
                rounded-lg bg-background p-3
              ">

                <div className="
                  flex items-center gap-2
                ">

                  <CheckCircle2 className="
                    h-4 w-4 text-success
                  " />

                  <p className="
                    text-xs text-muted
                  ">

                    Enabled

                  </p>

                </div>

                <p className="
                  mt-2 text-xl font-semibold
                  text-foreground
                ">

                  {summary.enabledRules}

                </p>

              </div>

              <div className="
                rounded-lg bg-background p-3
              ">

                <div className="
                  flex items-center gap-2
                ">

                  <PowerOff className="
                    h-4 w-4 text-muted
                  " />

                  <p className="
                    text-xs text-muted
                  ">

                    Disabled

                  </p>

                </div>

                <p className="
                  mt-2 text-xl font-semibold
                  text-foreground
                ">

                  {summary.disabledRules}

                </p>

              </div>

            </div>

          </div>


          {/* AVAILABILITY TYPE BREAKDOWN */}

          <div className="
            space-y-4 rounded-xl
            border border-border
            bg-surface p-5 shadow-sm
          ">

            <div className="flex items-center gap-2">

              <SlidersHorizontal className="
                h-4 w-4 text-primary
              " />

              <h3 className="
                text-sm font-semibold
                text-foreground
              ">

                Enabled rule types

              </h3>

            </div>

            <BreakdownItem
              label="Unavailable"
              value={summary.unavailableRules}
              total={summary.enabledRules}
              barClassName="bg-danger"
            />

            <BreakdownItem
              label="Preferred"
              value={summary.preferredRules}
              total={summary.enabledRules}
              barClassName="bg-success"
            />

            <BreakdownItem
              label="Avoid"
              value={summary.avoidRules}
              total={summary.enabledRules}
              barClassName="bg-warning"
            />

            <p className="
              border-t border-border pt-3
              text-xs text-muted
            ">

              Unavailable rules represent hard
              constraints. Preferred and avoid
              rules represent soft scheduling
              preferences.

            </p>

          </div>


          {/* EFFECTIVE DATE BREAKDOWN */}

          <div className="
            space-y-4 rounded-xl
            border border-border
            bg-surface p-5 shadow-sm
          ">

            <div className="flex items-center gap-2">

              <CalendarDays className="
                h-4 w-4 text-primary
              " />

              <h3 className="
                text-sm font-semibold
                text-foreground
              ">

                Effective date status

              </h3>

            </div>

            <BreakdownItem
              label="Within date range"
              value={summary.currentRules}
              total={summary.enabledRules}
              barClassName="bg-primary"
            />

            <BreakdownItem
              label="Upcoming"
              value={summary.upcomingRules}
              total={summary.enabledRules}
              barClassName="bg-info"
            />

            <BreakdownItem
              label="Expired"
              value={summary.expiredRules}
              total={summary.enabledRules}
              barClassName="bg-muted"
            />

            <p className="
              border-t border-border pt-3
              text-xs text-muted
            ">

              Based on enabled rules and the
              organization's local calendar date.
              Recurrence determines which specific
              dates are affected.

            </p>

          </div>


          {/* RECURRENCE AND TIME CONFIGURATION */}

          <div className="
            space-y-4 rounded-xl
            border border-border
            bg-surface p-5 shadow-sm
          ">

            <div className="flex items-center gap-2">

              <Clock className="
                h-4 w-4 text-primary
              " />

              <h3 className="
                text-sm font-semibold
                text-foreground
              ">

                Recurrence and duration

              </h3>

            </div>

            <div className="
              grid grid-cols-3 gap-2
            ">

              {[
                {
                  label: "One time",
                  value: summary.oneTimeRules,
                },
                {
                  label: "Weekly",
                  value: summary.weeklyRules,
                },
                {
                  label: "Daily",
                  value: summary.dailyRules,
                },
              ].map((item) => (

                <div
                  key={item.label}
                  className="
                    rounded-lg border border-border
                    bg-background p-3
                  "
                >

                  <p className="
                    text-xs text-muted
                  ">

                    {item.label}

                  </p>

                  <p className="
                    mt-1 text-xl font-semibold
                    tabular-nums text-foreground
                  ">

                    {item.value}

                  </p>

                </div>

              ))}

            </div>

            <div className="
              space-y-3 border-t
              border-border pt-4
            ">

              <BreakdownItem
                label="All-day rules"
                value={summary.allDayRules}
                total={summary.enabledRules}
                barClassName="bg-primary"
              />

              <BreakdownItem
                label="Timed rules"
                value={summary.timedRules}
                total={summary.enabledRules}
                barClassName="bg-secondary"
              />

            </div>

          </div>

        </div>

      )}


      {/* ============================================= */}
      {/* EXPIRED RULE NOTICE */}
      {/* ============================================= */}

      {summary.expiredRules > 0 && (

        <div className="
          flex items-start gap-3
          rounded-xl border border-warning/20
          bg-warning/5 p-4
        ">

          <AlertTriangle className="
            mt-0.5 h-5 w-5 shrink-0
            text-warning
          " />

          <div>

            <p className="
              text-sm font-semibold
              text-foreground
            ">

              Expired availability rules

            </p>

            <p className="
              mt-1 text-sm text-muted
            ">

              {summary.expiredRules}

              {" enabled "}

              {summary.expiredRules === 1
                ? "rule has"
                : "rules have"}

              {" reached the end of their effective date range. "}

              These rules remain saved but do not
              affect future scheduling dates.

            </p>

          </div>

        </div>

      )}


      {/* ============================================= */}
      {/* AVAILABILITY INTERPRETATION */}
      {/* ============================================= */}

      <div className="
        flex items-start gap-3
        rounded-xl border border-border
        bg-surface p-4
      ">

        <Info className="
          mt-0.5 h-5 w-5 shrink-0
          text-primary
        " />

        <div>

          <p className="
            text-sm font-semibold
            text-foreground
          ">

            Understanding availability

          </p>

          <p className="
            mt-1 text-sm leading-relaxed
            text-muted
          ">

            These statistics represent configured
            availability rules, not confirmed free
            time. Academic classes, other commitments,
            and overlapping availability rules must
            also be considered when determining
            whether an athlete can attend an event.

          </p>

        </div>

      </div>

    </section>

  );

}