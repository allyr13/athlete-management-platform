import { Mail } from "lucide-react";

import {
  formatTeamRole,
  type StaffInvitation,
} from "../../lib/staff";

import {
  RevokeInvitationButton,
} from "./revoke-invitation-button";

type StaffInvitationsTableProps = {
  invitations: StaffInvitation[];
  timezone: string;
  isOrganizationAdmin: boolean;
};

const statusStyles: Record<string, string> = {
  pending: "bg-warning/10 text-warning",
  accepted: "bg-success/10 text-success",
  expired: "bg-background text-muted",
  revoked: "bg-danger/10 text-danger",
};

export function StaffInvitationsTable({
  invitations,
  timezone,
  isOrganizationAdmin,
}: StaffInvitationsTableProps) {
  const dateFormatter =
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: timezone,
    });

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

      <div className="border-b border-border p-5">

        <h2 className="text-lg font-semibold">
          Staff invitations
        </h2>

        <p className="mt-1 text-sm text-muted">
          Track pending invitations and invitation history.
        </p>

      </div>

      {invitations.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center p-8 text-center">

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
            <Mail className="h-7 w-7 text-primary" />
          </div>

          <h3 className="mt-4 font-semibold">
            No invitations yet
          </h3>

          <p className="mt-2 text-sm text-muted">
            Staff invitations will appear here
            once they are created.
          </p>

        </div>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full min-w-[750px] text-left text-sm">

            <thead className="border-b border-border bg-background text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">
                  Email
                </th>

                <th className="px-5 py-3 font-medium">
                  Assigned role
                </th>

                <th className="px-5 py-3 font-medium">
                  Status
                </th>

                <th className="px-5 py-3 font-medium">
                  Expires
                </th>

                <th className="px-5 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">

              {invitations.map((invitation) => {
                const isPending =
                  invitation.effectiveStatus ===
                  "pending";

                const canRevoke =
                  isPending &&
                  (
                    isOrganizationAdmin ||
                    invitation.team_role !==
                      "head_coach"
                  );

                return (
                  <tr
                    key={invitation.id}
                    className="transition-colors hover:bg-background/50"
                  >

                    <td className="px-5 py-4">

                      <p className="font-medium">
                        {invitation.email}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        Invited{" "}
                        {dateFormatter.format(
                          new Date(
                            invitation.created_at
                          )
                        )}
                      </p>

                    </td>

                    <td className="px-5 py-4">
                      {formatTeamRole(
                        invitation.team_role
                      )}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                          statusStyles[
                            invitation.effectiveStatus
                          ] ??
                          "bg-background text-muted"
                        }`}
                      >
                        {invitation.effectiveStatus}
                      </span>

                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-muted">
                      {dateFormatter.format(
                        new Date(
                          invitation.expires_at
                        )
                      )}
                    </td>

                    <td className="px-5 py-4 text-right">

                      {canRevoke ? (
                        <RevokeInvitationButton
                          teamId={
                            invitation.team_id
                          }
                          invitationId={
                            invitation.id
                          }
                          email={
                            invitation.email
                          }
                        />
                      ) : (
                        <span className="text-xs text-muted">
                          {isPending
                            ? "Restricted"
                            : "—"}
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
        {invitations.length} total{" "}
        {invitations.length === 1
          ? "invitation"
          : "invitations"}
      </div>

    </section>
  );
}