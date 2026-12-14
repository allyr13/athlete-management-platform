import { redirect } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { createClient } from "@repo/supabase/server";
import { LogoutButton } from "../../components/auth/logout-button";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", user.id)
      .single();

  if (profileError) {
    console.error("Profile retrieval error:", profileError);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-lg space-y-6 rounded-xl border border-border bg-surface p-8 shadow-sm">

        <div className="flex items-center gap-3">
          <CalendarDays className="h-9 w-9 text-primary" />

          <span className="text-3xl font-bold text-primary">
            SynQ
          </span>
        </div>

        <div className="h-1 w-12 rounded-full bg-secondary" />

        <div>
          <h1 className="text-2xl font-bold">
            Welcome, {profile?.first_name || "Coach"}!
          </h1>

          <p className="mt-2 text-sm text-muted">
            You are successfully authenticated.
          </p>
        </div>

        <div className="space-y-4 rounded-lg border border-border bg-background p-4">
          <div>
            <p className="text-xs font-medium text-muted">
              Full name
            </p>

            <p className="mt-1 text-sm font-medium">
              {profile?.first_name} {profile?.last_name}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-muted">
              Email address
            </p>

            <p className="mt-1 text-sm font-medium">
              {user.email}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-muted">
              Authentication status
            </p>

            <p className="mt-1 text-sm font-medium text-success">
              Authenticated
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-muted">
              Profile status
            </p>

            <p
              className={`mt-1 text-sm font-medium ${
                profileError || !profile
                  ? "text-danger"
                  : "text-success"
              }`}
            >
              {profileError || !profile
                ? "Unable to retrieve profile"
                : "Profile successfully retrieved"}
            </p>
          </div>
        </div>

        <LogoutButton />
      </div>
    </main>
  );
}