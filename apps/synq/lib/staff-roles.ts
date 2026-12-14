export const TEAM_ROLES = [
  {
    value: "head_coach",
    label: "Head coach",
    description:
      "Manage staff, athletes, schedules, and team settings.",
  },
  {
    value: "assistant_coach",
    label: "Assistant coach",
    description:
      "Manage athletes, availability, and team scheduling.",
  },
  {
    value: "graduate_assistant",
    label: "Graduate assistant",
    description:
      "Assist with roster management and scheduling operations.",
  },
  {
    value: "team_manager",
    label: "Team manager",
    description:
      "Manage schedules and availability without editing athlete records.",
  },
  {
    value: "viewer",
    label: "Viewer",
    description:
      "Read-only access to team information.",
  },
] as const;

export type TeamRole =
  (typeof TEAM_ROLES)[number]["value"];

export function isTeamRole(
  value: string
): value is TeamRole {
  return TEAM_ROLES.some(
    (role) => role.value === value
  );
}

export function getInvitableRoles(
  isOrganizationAdmin: boolean
) {
  return TEAM_ROLES.filter(
    (role) =>
      isOrganizationAdmin ||
      role.value !== "head_coach"
  );
}