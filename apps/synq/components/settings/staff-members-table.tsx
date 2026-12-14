import {
  Users,
  ShieldCheck,
} from "lucide-react";

import {
  formatTeamRole,
  type TeamStaffMember,
} from "../../lib/staff";

import {
  InviteStaffDialog,
} from "./invite-staff-dialog";

import {
  ManageStaffDialog,
} from "./manage-staff-dialog";

type StaffMembersTableProps = {
  staff: TeamStaffMember[];
  currentUserId: string;
  teamId: string;
  teamName: string;
  timezone: string;
  isOrganizationAdmin: boolean;
};

function getInitials(
  firstName: string | null,
  lastName: string | null,
  email: string | null
): string {
  return (
    [
      firstName?.trim().charAt(0),
      lastName?.trim().charAt(0),
    ]
      .filter(Boolean)
      .join("")
      .toUpperCase() ||
    email?.charAt(0).toUpperCase() ||
    "U"
  );
}

export function StaffMembersTable({
  staff,
  currentUserId,
  teamId,
  teamName,
  timezone,
  isOrganizationAdmin,
}: StaffMembersTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5">

        <div>
          <h2 className="text-lg font-semibold">
            Team staff
          </h2>

          <p className="mt-1 text-sm text-muted">
            Manage staff assigned directly to your team.
          </p>
        </div>

        <InviteStaffDialog
          key={teamId}
          teamId={teamId}
          teamName={teamName}
          timezone={timezone}
          isOrganizationAdmin={
            isOrganizationAdmin
          }
        />

      </div>

      {staff.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft">
            <Users className="h-8 w-8 text-primary" />
          </div>

          <h3 className="mt-4 text-lg font-semibold">
            No assigned staff members yet
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Invite assistant coaches, graduate
            assistants, team managers, and other
            staff to collaborate.
          </p>

        </div>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full min-w-[650px] text-left text-sm">

            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">
                  Staff member
                </th>

                <th className="px-5 py-3 font-medium">
                  Team role
                </th>

                <th className="px-5 py-3 font-medium">
                  Status
                </th>

                <th className="px-5 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">

              {staff.map((member) => {
                const fullName =
                  [
                    member.first_name,
                    member.last_name,
                  ]
                    .filter(Boolean)
                    .join(" ") ||
                  member.email ||
                  "Staff member";

                const isCurrentUser =
                  member.user_id === currentUserId;

                const isMemberOrganizationAdmin =
                  ["owner", "admin"].includes(
                    member.organization_role
                  );

                const canManageMember =
                  member.is_active &&
                  !isCurrentUser &&
                  !isMemberOrganizationAdmin &&
                  (
                    isOrganizationAdmin ||
                    member.team_role !== "head_coach"
                  );

                return (
                  <tr
                    key={member.membership_id}
                    className="transition-colors hover:bg-background/50"
                  >

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                          {getInitials(
                            member.first_name,
                            member.last_name,
                            member.email
                          )}
                        </div>

                        <div>
                          <p className="font-semibold">
                            {fullName}

                            {isCurrentUser && (
                              <span className="ml-2 text-xs font-normal text-muted">
                                (You)
                              </span>
                            )}
                          </p>

                          <p className="mt-0.5 text-xs text-muted">
                            {member.email}
                          </p>
                        </div>

                      </div>

                    </td>

                    <td className="px-5 py-4">

                      <p className="font-medium">
                        {formatTeamRole(
                          member.team_role
                        )}
                      </p>

                      {isMemberOrganizationAdmin && (
                        <div className="mt-1 flex items-center gap-1 text-xs capitalize text-muted">

                          <ShieldCheck className="h-3 w-3" />

                          Organization{" "}
                          {member.organization_role}

                        </div>
                      )}

                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          member.is_active
                            ? "bg-success/10 text-success"
                            : "bg-background text-muted"
                        }`}
                      >
                        {member.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>

                    </td>

                    <td className="px-5 py-4 text-right">

                      {canManageMember ? (
                        <ManageStaffDialog
                          key={`${member.membership_id}:${member.team_role}`}
                          teamId={teamId}
                          membershipId={
                            member.membership_id
                          }
                          name={fullName}
                          email={member.email}
                          currentRole={
                            member.team_role
                          }
                          isOrganizationAdmin={
                            isOrganizationAdmin
                          }
                        />
                      ) : (
                        <span className="text-xs text-muted">
                          {isCurrentUser
                            ? "Your account"
                            : !member.is_active
                              ? "Inactive"
                              : "Restricted"}
                        </span>
                      )}

                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>
      )}

      <div className="border-t border-border px-5 py-3 text-xs text-muted">
        {staff.length} assigned staff{" "}
        {staff.length === 1
          ? "member"
          : "members"}
      </div>

    </section>
  );
}