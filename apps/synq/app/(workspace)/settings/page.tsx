import {
  Users,
  Mail,
  UserMinus,
  ShieldCheck,
} from "lucide-react";

import {
  requireSynQManager,
} from "../../../lib/workspace";

import {
  getTeamStaff,
  getStaffInvitations,
  formatTeamRole,
} from "../../../lib/staff";

import {
  DashboardStatCard,
} from "../../../components/dashboard/dashboard-stat-card";

import {
  StaffMembersTable,
} from "../../../components/settings/staff-members-table";

import {
  StaffInvitationsTable,
} from "../../../components/settings/staff-invitations-table";

export default async function SettingsPage() {
  const {
    user,
    supabase,
    activeOrganization,
    activeTeam,
    role,
  } = await requireSynQManager();

  const [
    staff,
    invitations,
    profileResult,
  ] = await Promise.all([
    getTeamStaff(activeTeam.id),

    getStaffInvitations(activeTeam.id),

    supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const activeStaffCount = staff.filter(
    (member) => member.is_active
  ).length;

  const inactiveStaffCount = staff.filter(
    (member) => !member.is_active
  ).length;

  const pendingInvitationCount =
    invitations.filter(
      (invitation) =>
        invitation.effectiveStatus === "pending"
    ).length;

  const profile = profileResult.data;

  const fullName =
    [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .join(" ") ||
    user.email ||
    "User";

  const initials =
    [
      profile?.first_name?.charAt(0),
      profile?.last_name?.charAt(0),
    ]
      .filter(Boolean)
      .join("")
      .toUpperCase() ||
    user.email?.charAt(0).toUpperCase() ||
    "U";

  const isOrganizationAdmin =
    role === "owner" || role === "admin";

  const currentMembership = staff.find(
    (member) =>
      member.user_id === user.id &&
      member.is_active
  );

  const accessLabel = isOrganizationAdmin
    ? `Organization ${role}`
    : currentMembership
      ? formatTeamRole(
          currentMembership.team_role
        )
      : "Team management access";

  return (
    <div className="space-y-6">

      <section>

        <div className="mb-4">

          <h2 className="text-lg font-semibold">
            Staff overview
          </h2>

          <p className="mt-1 text-sm text-muted">
            Manage access to {activeTeam.name}.
          </p>

        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          <DashboardStatCard
            label="Active staff"
            value={activeStaffCount}
            description="Active assigned team members"
            icon={Users}
          />

          <DashboardStatCard
            label="Pending invitations"
            value={pendingInvitationCount}
            description="Awaiting acceptance"
            icon={Mail}
            variant="warning"
          />

          <DashboardStatCard
            label="Inactive staff"
            value={inactiveStaffCount}
            description="Inactive team memberships"
            icon={UserMinus}
          />

        </div>

      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">

        <h2 className="text-lg font-semibold">
          Your access
        </h2>

        <div className="mt-4 flex flex-wrap items-center gap-4">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {initials}
          </div>

          <div className="min-w-0 flex-1">

            <p className="font-semibold">
              {fullName}
            </p>

            <p className="mt-1 break-all text-xs text-muted">
              {user.email}
            </p>

          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-medium capitalize text-foreground">

            <ShieldCheck className="h-4 w-4" />

            {accessLabel}

          </div>

        </div>

        <div className="mt-4 rounded-xl bg-background p-4 text-sm leading-relaxed text-muted">

          {isOrganizationAdmin
            ? `Your organization-level role grants management access to teams within ${activeOrganization.name}, subject to product access requirements. A separate team membership is not required.`
            : `Your assigned team role grants management access to ${activeTeam.name}.`}

        </div>

      </section>

      <StaffMembersTable
        key={`staff-${activeTeam.id}`}
        staff={staff}
        currentUserId={user.id}
        teamId={activeTeam.id}
        teamName={activeTeam.name}
        timezone={activeOrganization.timezone}
        isOrganizationAdmin={isOrganizationAdmin}
        />

      <StaffInvitationsTable
        key={`invitations-${activeTeam.id}`}
        invitations={invitations}
        timezone={activeOrganization.timezone}
        isOrganizationAdmin={isOrganizationAdmin}
      />

    </div>
  );
}