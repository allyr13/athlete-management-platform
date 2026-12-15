import type { ScheduledEventType } from "./scheduled-events";
import type { ResolvedPracticeGroup } from "./practice-groups";
import type { RosterAthlete } from "./athletes";


export type SchedulingRequirementRow = {
  id: string;
  team_id: string;
  organization_id: string;

  name: string;
  description: string | null;

  event_type: string;

  location: string | null;
  notes: string | null;

  duration_minutes: number;
  sessions_per_week: number;

  allowed_days: number[];
  preferred_days: number[];

  earliest_start_time: string;
  latest_end_time: string;

  priority: number;

  max_sessions_per_day: number;
  min_days_between_sessions: number;

  sort_order: number;
  is_active: boolean;

  created_at: string;
  updated_at: string;
};

export type SchedulingRequirementGroupRow = {
  scheduling_requirement_id: string;
  practice_group_id: string;
  created_at: string;
};


// =========================================================
// CONSTANTS
// =========================================================

export const SCHEDULING_WEEKDAYS = [
  { value: 1, label: "Monday", shortLabel: "Mon" },
  { value: 2, label: "Tuesday", shortLabel: "Tue" },
  { value: 3, label: "Wednesday", shortLabel: "Wed" },
  { value: 4, label: "Thursday", shortLabel: "Thu" },
  { value: 5, label: "Friday", shortLabel: "Fri" },
  { value: 6, label: "Saturday", shortLabel: "Sat" },
  { value: 7, label: "Sunday", shortLabel: "Sun" },
] as const;

export const SCHEDULING_PRIORITIES = [
  { value: 1, label: "Low" },
  { value: 2, label: "Below normal" },
  { value: 3, label: "Normal" },
  { value: 4, label: "High" },
  { value: 5, label: "Critical" },
] as const;

export const SCHEDULING_REQUIREMENT_LIMITS = {
  minDuration: 15,
  maxDuration: 720,
  durationIncrement: 15,

  minWeeklySessions: 1,
  maxWeeklySessions: 21,

  minDailySessions: 1,
  maxDailySessions: 3,

  minSessionSpacing: 0,
  maxSessionSpacing: 6,

  minPriority: 1,
  maxPriority: 5,

  maxNameLength: 100,
  maxDescriptionLength: 2000,
  maxLocationLength: 200,
  maxNotesLength: 2000,
} as const;


// =========================================================
// BASIC TYPES
// =========================================================

export type SchedulingWeekday =
  (typeof SCHEDULING_WEEKDAYS)[number]["value"];

export type SchedulingPriority =
  (typeof SCHEDULING_PRIORITIES)[number]["value"];


// =========================================================
// SCHEDULING REQUIREMENT
// =========================================================

export type SchedulingRequirement = {
  id: string;

  teamId: string;
  organizationId: string;

  name: string;
  description: string | null;

  eventType: ScheduledEventType;

  location: string | null;
  notes: string | null;

  durationMinutes: number;
  sessionsPerWeek: number;

  allowedDays: SchedulingWeekday[];
  preferredDays: SchedulingWeekday[];

  earliestStartTime: string;
  latestEndTime: string;

  priority: SchedulingPriority;

  maxSessionsPerDay: number;
  minDaysBetweenSessions: number;

  practiceGroupIds: string[];

  sortOrder: number;
  isActive: boolean;

  createdAt: string;
  updatedAt: string;
};


// =========================================================
// RESOLVED REQUIREMENT
// =========================================================

export type ResolvedSchedulingRequirement =
  SchedulingRequirement & {
    practiceGroups: ResolvedPracticeGroup[];

    athletes: RosterAthlete[];

    athleteCount: number;
    practiceGroupCount: number;

    inactivePracticeGroupIds: string[];
    unresolvedPracticeGroupIds: string[];
    emptyPracticeGroupIds: string[];

    hasInactivePracticeGroups: boolean;
    hasUnresolvedPracticeGroups: boolean;
    hasEmptyPracticeGroups: boolean;

    hasParticipants: boolean;

    weeklyRequiredMinutes: number;

    hasFeasibleFrequency: boolean;
    hasFeasibleTimeWindow: boolean;

    isSchedulable: boolean;
  };


// =========================================================
// MUTATION INPUTS
// =========================================================

export type CreateSchedulingRequirementInput = {
  name: string;
  description: string;

  eventType: ScheduledEventType;

  location: string;
  notes: string;

  durationMinutes: number;
  sessionsPerWeek: number;

  allowedDays: SchedulingWeekday[];
  preferredDays: SchedulingWeekday[];

  earliestStartTime: string;
  latestEndTime: string;

  priority: SchedulingPriority;

  maxSessionsPerDay: number;
  minDaysBetweenSessions: number;

  practiceGroupIds: string[];

  sortOrder: number;
  isActive: boolean;
};

export type UpdateSchedulingRequirementInput =
  CreateSchedulingRequirementInput & {
    schedulingRequirementId: string;
  };


// =========================================================
// QUERY OPTIONS
// =========================================================

export type SchedulingRequirementQueryOptions = {
  activeOnly?: boolean;

  eventTypes?: readonly ScheduledEventType[];

  practiceGroupIds?: readonly string[];
};


// =========================================================
// SUMMARY
// =========================================================

export type SchedulingRequirementSummary = {
  totalRequirements: number;

  activeRequirements: number;
  inactiveRequirements: number;

  schedulableRequirements: number;
  unschedulableActiveRequirements: number;

  totalWeeklySessions: number;
  totalWeeklyMinutes: number;

  schedulableWeeklySessions: number;
  schedulableWeeklyMinutes: number;

  uniqueAthletes: number;
  uniquePracticeGroups: number;

  requirementsWithoutParticipants: number;
  requirementsWithInvalidGroups: number;
  requirementsWithInfeasibleConstraints: number;
};


// =========================================================
// DEFAULT VALUES
// =========================================================

export const DEFAULT_SCHEDULING_REQUIREMENT_VALUES:
  Readonly<CreateSchedulingRequirementInput> = {
    name: "",
    description: "",

    eventType: "practice",

    location: "",
    notes: "",

    durationMinutes: 60,
    sessionsPerWeek: 1,

    allowedDays: [1, 2, 3, 4, 5],
    preferredDays: [],

    earliestStartTime: "08:00",
    latestEndTime: "18:00",

    priority: 3,

    maxSessionsPerDay: 1,
    minDaysBetweenSessions: 0,

    practiceGroupIds: [],

    sortOrder: 0,
    isActive: true,
  };

export function createEmptySchedulingRequirement():
  CreateSchedulingRequirementInput {
  return {
    ...DEFAULT_SCHEDULING_REQUIREMENT_VALUES,

    allowedDays: [
      ...DEFAULT_SCHEDULING_REQUIREMENT_VALUES.allowedDays,
    ],

    preferredDays: [],
    practiceGroupIds: [],
  };
}


// =========================================================
// TYPE GUARDS
// =========================================================

export function isSchedulingWeekday(
  value: unknown
): value is SchedulingWeekday {
  return SCHEDULING_WEEKDAYS.some(
    (day) => day.value === value
  );
}

export function isSchedulingPriority(
  value: unknown
): value is SchedulingPriority {
  return SCHEDULING_PRIORITIES.some(
    (priority) => priority.value === value
  );
}


// =========================================================
// WEEKDAY UTILITIES
// =========================================================

export function normalizeSchedulingWeekdays(
  days: readonly number[]
): SchedulingWeekday[] {
  return [...new Set(days)]
    .filter(isSchedulingWeekday)
    .sort((a, b) => a - b);
}

export function formatSchedulingWeekday(
  day: SchedulingWeekday,
  short = false
): string {
  const definition = SCHEDULING_WEEKDAYS.find(
    (item) => item.value === day
  );

  if (!definition) {
    return "Unknown";
  }

  return short
    ? definition.shortLabel
    : definition.label;
}

export function formatSchedulingWeekdays(
  days: readonly SchedulingWeekday[],
  short = true
): string {
  const normalized =
    normalizeSchedulingWeekdays(days);

  if (normalized.length === 0) {
    return "None";
  }

  if (normalized.length === 7) {
    return "Every day";
  }

  if (normalized.join(",") === "1,2,3,4,5") {
    return "Monday–Friday";
  }

  if (normalized.join(",") === "6,7") {
    return "Weekend";
  }

  return normalized
    .map((day) =>
      formatSchedulingWeekday(day, short)
    )
    .join(", ");
}


// =========================================================
// PRIORITY UTILITIES
// =========================================================

export function formatSchedulingPriority(
  priority: SchedulingPriority
): string {
  return (
    SCHEDULING_PRIORITIES.find(
      (item) => item.value === priority
    )?.label ?? "Unknown"
  );
}


// =========================================================
// TIME UTILITIES
// =========================================================

export function schedulingRequirementTimeToSeconds(
  time: string
): number {
  const match = time.match(
    /^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/
  );

  if (!match) {
    return Number.NaN;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);

  const fraction = match[4]
    ? Number(`0.${match[4]}`)
    : 0;

  if (
    hours > 24 ||
    minutes > 59 ||
    seconds > 59
  ) {
    return Number.NaN;
  }

  if (
    hours === 24 &&
    (minutes !== 0 ||
      seconds !== 0 ||
      fraction !== 0)
  ) {
    return Number.NaN;
  }

  return (
    hours * 3600 +
    minutes * 60 +
    seconds +
    fraction
  );
}

export function getSchedulingRequirementWindowMinutes(
  requirement: Pick<
    SchedulingRequirement,
    "earliestStartTime" | "latestEndTime"
  >
): number {
  const start =
    schedulingRequirementTimeToSeconds(
      requirement.earliestStartTime
    );

  const end =
    schedulingRequirementTimeToSeconds(
      requirement.latestEndTime
    );

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    return 0;
  }

  return (end - start) / 60;
}

export function getSchedulingRequirementWeeklyMinutes(
  requirement: Pick<
    SchedulingRequirement,
    "durationMinutes" | "sessionsPerWeek"
  >
): number {
  return (
    requirement.durationMinutes *
    requirement.sessionsPerWeek
  );
}

export function hasFeasibleSchedulingTimeWindow(
  requirement: Pick<
    SchedulingRequirement,
    | "earliestStartTime"
    | "latestEndTime"
    | "durationMinutes"
  >
): boolean {
  return (
    Number.isInteger(requirement.durationMinutes) &&
    requirement.durationMinutes > 0 &&
    getSchedulingRequirementWindowMinutes(
      requirement
    ) >= requirement.durationMinutes
  );
}


// =========================================================
// FREQUENCY AND SPACING UTILITIES
// =========================================================

export function getMaximumSchedulingRequirementSessions(
  requirement: Pick<
    SchedulingRequirement,
    | "allowedDays"
    | "maxSessionsPerDay"
    | "minDaysBetweenSessions"
    | "durationMinutes"
    | "earliestStartTime"
    | "latestEndTime"
  >
): number {
  const days =
    normalizeSchedulingWeekdays(
      requirement.allowedDays
    );

  if (
    days.length === 0 ||
    !Number.isInteger(
      requirement.maxSessionsPerDay
    ) ||
    requirement.maxSessionsPerDay < 1 ||
    !Number.isInteger(
      requirement.minDaysBetweenSessions
    ) ||
    requirement.minDaysBetweenSessions < 0 ||
    !hasFeasibleSchedulingTimeWindow(requirement)
  ) {
    return 0;
  }

  const windowMinutes =
    getSchedulingRequirementWindowMinutes(
      requirement
    );

  const dailyCapacity = Math.min(
    requirement.maxSessionsPerDay,
    Math.floor(
      windowMinutes / requirement.durationMinutes
    )
  );

  const spacing =
    requirement.minDaysBetweenSessions;

  if (spacing === 0) {
    return days.length * dailyCapacity;
  }

  // Positive spacing prohibits multiple sessions
  // on the same calendar date.

  let maximumSessions = 0;
  let previousDay: number | null = null;

  for (const day of days) {
    if (
      previousDay === null ||
      day - previousDay >= spacing
    ) {
      maximumSessions++;
      previousDay = day;
    }
  }

  return maximumSessions;
}

export function hasFeasibleSchedulingFrequency(
  requirement: Pick<
    SchedulingRequirement,
    | "allowedDays"
    | "sessionsPerWeek"
    | "maxSessionsPerDay"
    | "minDaysBetweenSessions"
    | "durationMinutes"
    | "earliestStartTime"
    | "latestEndTime"
  >
): boolean {
  return (
    Number.isInteger(requirement.sessionsPerWeek) &&
    requirement.sessionsPerWeek > 0 &&
    requirement.sessionsPerWeek <=
      getMaximumSchedulingRequirementSessions(
        requirement
      )
  );
}


// =========================================================
// GROUP ASSIGNMENT NORMALIZATION
// =========================================================

export function groupSchedulingRequirementAssignments(
  assignments:
    readonly SchedulingRequirementGroupRow[]
): Map<string, string[]> {
  const grouped = new Map<string, Set<string>>();

  for (const assignment of assignments) {
    const requirementId =
      assignment.scheduling_requirement_id;

    const groupIds =
      grouped.get(requirementId) ??
      new Set<string>();

    groupIds.add(assignment.practice_group_id);

    grouped.set(requirementId, groupIds);
  }

  return new Map(
    [...grouped.entries()].map(
      ([requirementId, groupIds]) => [
        requirementId,
        [...groupIds].sort(),
      ]
    )
  );
}


// =========================================================
// DATABASE NORMALIZATION
// =========================================================

export function normalizeSchedulingRequirement(
  row: SchedulingRequirementRow,
  practiceGroupIds: readonly string[] = []
): SchedulingRequirement {
  const validEventTypes = [
    "practice",
    "individual",
    "bullpen",
    "lift",
    "meeting",
    "game",
    "other",
  ] as const;

  const eventType = validEventTypes.find(
    (type) => type === row.event_type
  );

  if (!eventType) {
    throw new Error(
      `Invalid scheduling requirement event type: ${row.event_type}`
    );
  }

  if (!isSchedulingPriority(row.priority)) {
    throw new Error(
      `Invalid scheduling requirement priority: ${row.priority}`
    );
  }

  return {
    id: row.id,

    teamId: row.team_id,
    organizationId: row.organization_id,

    name: row.name,
    description: row.description,

    eventType,

    location: row.location,
    notes: row.notes,

    durationMinutes: row.duration_minutes,
    sessionsPerWeek: row.sessions_per_week,

    allowedDays:
      normalizeSchedulingWeekdays(
        row.allowed_days
      ),

    preferredDays:
      normalizeSchedulingWeekdays(
        row.preferred_days
      ),

    earliestStartTime:
      row.earliest_start_time,

    latestEndTime:
      row.latest_end_time,

    priority: row.priority,

    maxSessionsPerDay:
      row.max_sessions_per_day,

    minDaysBetweenSessions:
      row.min_days_between_sessions,

    practiceGroupIds: [
      ...new Set(practiceGroupIds),
    ].sort(),

    sortOrder: row.sort_order,
    isActive: row.is_active,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


// =========================================================
// REQUIREMENT SORTING
// =========================================================

export function sortSchedulingRequirements<
  T extends SchedulingRequirement
>(
  requirements: readonly T[]
): T[] {
  return [...requirements].sort(
    (a, b) =>
      Number(b.isActive) -
        Number(a.isActive) ||

      a.sortOrder - b.sortOrder ||

      b.priority - a.priority ||

      a.name.localeCompare(b.name) ||

      a.id.localeCompare(b.id)
  );
}


// =========================================================
// REQUIREMENT RESOLUTION
// =========================================================

export function resolveSchedulingRequirement(
  requirement: SchedulingRequirement,
  groups: readonly ResolvedPracticeGroup[]
): ResolvedSchedulingRequirement {
  const groupsById = new Map(
    groups
      .filter(
        (group) =>
          group.teamId === requirement.teamId &&
          group.organizationId ===
            requirement.organizationId
      )
      .map((group) => [group.id, group])
  );

  const practiceGroups:
    ResolvedPracticeGroup[] = [];

  const unresolvedPracticeGroupIds: string[] = [];
  const inactivePracticeGroupIds: string[] = [];
  const emptyPracticeGroupIds: string[] = [];

  const athletesById =
    new Map<string, RosterAthlete>();

  const requestedGroupIds = [
    ...new Set(requirement.practiceGroupIds),
  ];

  for (const groupId of requestedGroupIds) {
    const group = groupsById.get(groupId);

    if (!group) {
      unresolvedPracticeGroupIds.push(groupId);
      continue;
    }

    practiceGroups.push(group);

    if (!group.isActive) {
      inactivePracticeGroupIds.push(groupId);
    }

    const scopedAthletes = group.athletes.filter(
      (athlete) =>
        athlete.teamId === requirement.teamId &&
        athlete.organizationId ===
          requirement.organizationId
    );

    if (scopedAthletes.length === 0) {
      emptyPracticeGroupIds.push(groupId);
    }

    for (const athlete of scopedAthletes) {
      athletesById.set(athlete.id, athlete);
    }
  }

  const athletes = [
    ...athletesById.values(),
  ].sort(
    (a, b) =>
      a.displayName.localeCompare(b.displayName) ||
      a.id.localeCompare(b.id)
  );

  const hasInactivePracticeGroups =
    inactivePracticeGroupIds.length > 0;

  const hasUnresolvedPracticeGroups =
    unresolvedPracticeGroupIds.length > 0;

  const hasEmptyPracticeGroups =
    emptyPracticeGroupIds.length > 0;

  const hasParticipants =
    athletes.length > 0;

  const hasFeasibleFrequency =
    hasFeasibleSchedulingFrequency(requirement);

  const hasFeasibleTimeWindow =
    hasFeasibleSchedulingTimeWindow(requirement);

  const isSchedulable =
    requirement.isActive &&
    requestedGroupIds.length > 0 &&
    hasParticipants &&
    !hasInactivePracticeGroups &&
    !hasUnresolvedPracticeGroups &&
    !hasEmptyPracticeGroups &&
    hasFeasibleFrequency &&
    hasFeasibleTimeWindow;

  return {
    ...requirement,

    practiceGroupIds: requestedGroupIds,

    practiceGroups,
    athletes,

    athleteCount: athletes.length,
    practiceGroupCount: practiceGroups.length,

    inactivePracticeGroupIds,
    unresolvedPracticeGroupIds,
    emptyPracticeGroupIds,

    hasInactivePracticeGroups,
    hasUnresolvedPracticeGroups,
    hasEmptyPracticeGroups,

    hasParticipants,

    weeklyRequiredMinutes:
      getSchedulingRequirementWeeklyMinutes(
        requirement
      ),

    hasFeasibleFrequency,
    hasFeasibleTimeWindow,

    isSchedulable,
  };
}

export function resolveSchedulingRequirements(
  requirements: readonly SchedulingRequirement[],
  groups: readonly ResolvedPracticeGroup[]
): ResolvedSchedulingRequirement[] {
  return sortSchedulingRequirements(
    requirements.map(
      (requirement) =>
        resolveSchedulingRequirement(
          requirement,
          groups
        )
    )
  );
}


// =========================================================
// FILTERING UTILITIES
// =========================================================

export function getActiveSchedulingRequirements<
  T extends SchedulingRequirement
>(
  requirements: readonly T[]
): T[] {
  return requirements.filter(
    (requirement) => requirement.isActive
  );
}

export function getSchedulableRequirements(
  requirements:
    readonly ResolvedSchedulingRequirement[]
): ResolvedSchedulingRequirement[] {
  return requirements.filter(
    (requirement) => requirement.isSchedulable
  );
}

export function getSchedulingRequirementsForGroup<
  T extends SchedulingRequirement
>(
  requirements: readonly T[],
  practiceGroupId: string
): T[] {
  return requirements.filter(
    (requirement) =>
      requirement.practiceGroupIds.includes(
        practiceGroupId
      )
  );
}


// =========================================================
// REQUIREMENT SUMMARY
// =========================================================

export function getSchedulingRequirementSummary(
  requirements:
    readonly ResolvedSchedulingRequirement[]
): SchedulingRequirementSummary {
  const active =
    getActiveSchedulingRequirements(requirements);

  const schedulable =
    getSchedulableRequirements(active);

  const athleteIds = new Set(
    active.flatMap(
      (requirement) =>
        requirement.athletes.map(
          (athlete) => athlete.id
        )
    )
  );

  const practiceGroupIds = new Set(
    active.flatMap(
      (requirement) =>
        requirement.practiceGroups.map(
          (group) => group.id
        )
    )
  );

  return {
    totalRequirements:
      requirements.length,

    activeRequirements:
      active.length,

    inactiveRequirements:
      requirements.length - active.length,

    schedulableRequirements:
      schedulable.length,

    unschedulableActiveRequirements:
      active.length - schedulable.length,

    totalWeeklySessions:
      active.reduce(
        (total, requirement) =>
          total + requirement.sessionsPerWeek,
        0
      ),

    totalWeeklyMinutes:
      active.reduce(
        (total, requirement) =>
          total + requirement.weeklyRequiredMinutes,
        0
      ),

    schedulableWeeklySessions:
      schedulable.reduce(
        (total, requirement) =>
          total + requirement.sessionsPerWeek,
        0
      ),

    schedulableWeeklyMinutes:
      schedulable.reduce(
        (total, requirement) =>
          total + requirement.weeklyRequiredMinutes,
        0
      ),

    uniqueAthletes:
      athleteIds.size,

    uniquePracticeGroups:
      practiceGroupIds.size,

    requirementsWithoutParticipants:
      active.filter(
        (requirement) =>
          !requirement.hasParticipants
      ).length,

    requirementsWithInvalidGroups:
      active.filter(
        (requirement) =>
          requirement.practiceGroupIds.length === 0 ||
          requirement.hasInactivePracticeGroups ||
          requirement.hasUnresolvedPracticeGroups ||
          requirement.hasEmptyPracticeGroups
      ).length,

    requirementsWithInfeasibleConstraints:
      active.filter(
        (requirement) =>
          !requirement.hasFeasibleFrequency ||
          !requirement.hasFeasibleTimeWindow
      ).length,
  };
}