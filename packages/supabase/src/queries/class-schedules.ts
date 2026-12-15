import "server-only";

import { createClient } from "../server";

import type {
  AthleteClassRow,
  ClassMeetingRow,
  AthleteClass,
  ClassMeeting,
  AthleteClassSchedule,
} from "../types/class-schedules";

import {
  isClassDeliveryMode,
  isClassMeetingType,
  isClassWeekday,
  classTimeToSeconds,
  getClassScheduleSummary,
} from "../types/class-schedules";


// =========================================================
// SELECT CONFIGURATION
// =========================================================

const ATHLETE_CLASS_SELECT = `
  id,
  team_athlete_id,
  team_id,
  organization_id,
  academic_term_id,
  course_name,
  course_code,
  delivery_mode,
  notes,
  created_at,
  updated_at,
  class_meetings (
    id,
    athlete_class_id,
    meeting_type,
    day_of_week,
    start_time,
    end_time,
    location,
    effective_start_date,
    effective_end_date,
    created_at,
    updated_at
  )
` as const;

const CLASS_PAGE_SIZE = 100;


// =========================================================
// QUERY ROW TYPES
// =========================================================

type AthleteClassQueryRow =
  AthleteClassRow & {
    class_meetings: ClassMeetingRow[];
  };


// =========================================================
// NORMALIZE CLASS MEETING
// =========================================================

export function normalizeClassMeeting(
  row: ClassMeetingRow
): ClassMeeting {
  if (
    !isClassMeetingType(row.meeting_type)
  ) {
    throw new Error(
      `Invalid class meeting type: ${row.meeting_type}`
    );
  }

  if (
    !isClassWeekday(row.day_of_week)
  ) {
    throw new Error(
      `Invalid class weekday: ${row.day_of_week}`
    );
  }

  return {
    id: row.id,

    athleteClassId:
      row.athlete_class_id,

    meetingType: row.meeting_type,

    dayOfWeek: row.day_of_week,

    startTime: row.start_time,
    endTime: row.end_time,

    location: row.location,

    effectiveStartDate:
      row.effective_start_date,

    effectiveEndDate:
      row.effective_end_date,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


// =========================================================
// NORMALIZE ATHLETE CLASS
// =========================================================

export function normalizeAthleteClass(
  row: AthleteClassQueryRow
): AthleteClass {
  if (
    !isClassDeliveryMode(row.delivery_mode)
  ) {
    throw new Error(
      `Invalid class delivery mode: ${row.delivery_mode}`
    );
  }

  const meetings = row.class_meetings
    .map(normalizeClassMeeting)
    .sort(
      (a, b) =>
        a.dayOfWeek - b.dayOfWeek ||
        classTimeToSeconds(a.startTime) -
          classTimeToSeconds(b.startTime) ||
        a.effectiveStartDate.localeCompare(
          b.effectiveStartDate
        ) ||
        a.id.localeCompare(b.id)
    );

  return {
    id: row.id,

    teamAthleteId:
      row.team_athlete_id,

    teamId: row.team_id,

    organizationId:
      row.organization_id,

    academicTermId:
      row.academic_term_id,

    courseName: row.course_name,

    courseCode: row.course_code,

    deliveryMode: row.delivery_mode,

    notes: row.notes,

    meetings,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


// =========================================================
// GET TEAM CLASSES
// =========================================================

export async function getTeamClasses(
  teamId: string,
  organizationId: string,
  academicTermId: string
): Promise<AthleteClass[]> {
  const supabase = await createClient();

  const classes: AthleteClass[] = [];

  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .schema("synq")
      .from("athlete_classes")
      .select(ATHLETE_CLASS_SELECT)
      .eq("team_id", teamId)
      .eq("organization_id", organizationId)
      .eq("academic_term_id", academicTermId)
      .order("course_name", {
        ascending: true,
      })
      .order("id", {
        ascending: true,
      })
      .range(
        offset,
        offset + CLASS_PAGE_SIZE - 1
      );

    if (error) {
      throw error;
    }

    classes.push(
      ...data.map(normalizeAthleteClass)
    );

    if (data.length < CLASS_PAGE_SIZE) {
      break;
    }

    offset += CLASS_PAGE_SIZE;
  }

  return classes;
}


// =========================================================
// GET INDIVIDUAL ATHLETE CLASSES
// =========================================================

export async function getAthleteClasses(
  teamId: string,
  organizationId: string,
  teamAthleteId: string,
  academicTermId: string
): Promise<AthleteClass[]> {
  const supabase = await createClient();

  const classes: AthleteClass[] = [];

  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .schema("synq")
      .from("athlete_classes")
      .select(ATHLETE_CLASS_SELECT)
      .eq("team_id", teamId)
      .eq("organization_id", organizationId)
      .eq("team_athlete_id", teamAthleteId)
      .eq("academic_term_id", academicTermId)
      .order("course_name", {
        ascending: true,
      })
      .order("id", {
        ascending: true,
      })
      .range(
        offset,
        offset + CLASS_PAGE_SIZE - 1
      );

    if (error) {
      throw error;
    }

    classes.push(
      ...data.map(normalizeAthleteClass)
    );

    if (data.length < CLASS_PAGE_SIZE) {
      break;
    }

    offset += CLASS_PAGE_SIZE;
  }

  return classes;
}


// =========================================================
// GET INDIVIDUAL CLASS
// =========================================================

export async function getAthleteClass(
  teamId: string,
  organizationId: string,
  academicTermId: string,
  classId: string
): Promise<AthleteClass | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .from("athlete_classes")
    .select(ATHLETE_CLASS_SELECT)
    .eq("id", classId)
    .eq("team_id", teamId)
    .eq("organization_id", organizationId)
    .eq("academic_term_id", academicTermId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data
    ? normalizeAthleteClass(data)
    : null;
}


// =========================================================
// GET ATHLETE CLASS SCHEDULE
// =========================================================

export async function getAthleteClassSchedule(
  teamId: string,
  organizationId: string,
  teamAthleteId: string,
  academicTermId: string
): Promise<AthleteClassSchedule> {
  const classes = await getAthleteClasses(
    teamId,
    organizationId,
    teamAthleteId,
    academicTermId
  );

  return {
    teamAthleteId,

    academicTermId,

    classes,

    summary:
      getClassScheduleSummary(classes),
  };
}


// =========================================================
// GROUP CLASSES BY ATHLETE
// =========================================================

export function groupClassesByAthlete(
  classes: AthleteClass[]
): Map<string, AthleteClass[]> {
  const groupedClasses = new Map<
    string,
    AthleteClass[]
  >();

  for (const athleteClass of classes) {
    const existingClasses =
      groupedClasses.get(
        athleteClass.teamAthleteId
      ) ?? [];

    existingClasses.push(athleteClass);

    groupedClasses.set(
      athleteClass.teamAthleteId,
      existingClasses
    );
  }

  return groupedClasses;
}


// =========================================================
// CLASS SCHEDULE PERMISSIONS
// =========================================================

export async function canManageClassSchedules(
  teamId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("synq")
    .rpc("can_manage_class_schedules", {
      p_team_id: teamId,
    });

  if (error) {
    throw error;
  }

  return data === true;
}

export async function canAccessClassSchedules(
  teamId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .schema("core")
    .rpc("can_access_product", {
      p_team_id: teamId,
      p_product_slug: "synq",
    });

  if (error) {
    throw error;
  }

  return data === true;
}