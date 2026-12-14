import {
  CalendarDays,
  CalendarCheck,
  Users,
  Clock,
} from "lucide-react";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  children: ReactNode;
  title: string;
  description: string;
};

const features = [
  {
    icon: Users,
    text: "Manage athlete availability",
  },
  {
    icon: CalendarCheck,
    text: "Simplify practice planning",
  },
  {
    icon: Clock,
    text: "Save time and eliminate conflicts",
  },
];

export function AuthLayout({
  children,
  title,
  description,
}: AuthLayoutProps) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Branding panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-white lg:flex">
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-48 -left-48 h-[500px] w-[500px] rounded-full border border-white/10" />

        <div className="relative flex items-center gap-3">
          <CalendarDays
            className="h-9 w-9 text-secondary"
          />

          <span className="text-3xl font-bold tracking-tight">
            SynQ
          </span>
        </div>

        <div className="relative max-w-lg">
          <div className="mb-8 h-1 w-14 rounded-full bg-secondary" />

          <h1 className="text-5xl font-bold leading-tight tracking-tight">
            Less scheduling.
            <br />
            More coaching.
          </h1>

          <p className="mt-6 text-lg leading-relaxed text-white/75">
            Bring your athletes, availability, and
            practice schedules together in one place.
          </p>

          <div className="mt-10 space-y-5">
            {features.map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-4"
              >
                <div className="rounded-lg bg-white/10 p-3">
                  <Icon className="h-5 w-5 text-secondary" />
                </div>

                <span className="text-sm font-medium">
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-white/60">
          Athletic scheduling, simplified.
        </p>
      </aside>

      {/* Authentication panel */}
      <section className="flex min-h-screen items-center justify-center bg-surface px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          {/* Mobile branding */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <CalendarDays className="h-8 w-8 text-primary" />

            <span className="text-3xl font-bold tracking-tight text-primary">
              SynQ
            </span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              {title}
            </h2>

            <p className="mt-2 text-sm text-muted">
              {description}
            </p>
          </div>

          {children}
        </div>
      </section>
    </main>
  );
}