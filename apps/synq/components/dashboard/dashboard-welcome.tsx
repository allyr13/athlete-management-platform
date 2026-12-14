import { CalendarDays } from "lucide-react";

type DashboardWelcomeProps = {
  firstName: string;
  teamName: string;
  organizationName: string;
  timezone: string;
};

export function DashboardWelcome({
  firstName,
  teamName,
  organizationName,
  timezone,
}: DashboardWelcomeProps) {
  const formattedDate = new Intl.DateTimeFormat(
    "en-US",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: timezone,
    }
  ).format(new Date());

  return (
    <section className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8">

      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-primary-foreground/5"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-24 h-64 w-64 rounded-full bg-primary-foreground/5"
      />

      <div className="relative z-10">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider opacity-75">
          <span>{organizationName}</span>
          <span>·</span>
          <span>{teamName}</span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {firstName}!
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-relaxed opacity-80">
              Manage your team, simplify scheduling,
              and make more time for coaching.
            </p>
          </div>

          <div className="hidden rounded-2xl bg-primary-foreground/10 p-4 sm:block">
            <CalendarDays className="h-10 w-10 text-secondary" />
          </div>
        </div>

        <div className="mt-5 h-1 w-12 rounded-full bg-secondary" />

        <div className="mt-5 flex items-center gap-2 text-sm opacity-80">
          <CalendarDays className="h-4 w-4" />
          <span>{formattedDate}</span>
        </div>
      </div>
    </section>
  );
}