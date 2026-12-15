import type { Database } from "../database.types";


// =========================================================
// DATABASE ROW TYPES
// =========================================================

export type AthleteClassRow =
  Database["synq"]["Tables"]["athlete_classes"]["Row"];

export type ClassMeetingRow =
  Database["synq"]["Tables"]["class_meetings"]["Row"];


// =========================================================
// DELIVERY MODES
// =========================================================

export const CLASS_DELIVERY_MODES = [
  {
    value: "in_person",
    label: "In person",
  },
  {
    value: "online_synchronous",
    label: "Online synchronous",
  },
  {
    value: "online_asynchronous",
    label: "Online asynchronous",
  },
  {
    value: "hybrid",
    label: "Hybrid",
  },
  {
    value: "other",
    label: "Other",
  },
] as const;

export type ClassDeliveryMode =
  (typeof CLASS_DELIVERY_MODES)[number]["value"];


// =========================================================
// MEETING TYPES
// =========================================================

export const CLASS_MEETING_TYPES = [
  {
    value: "lecture",
    label: "Lecture",
  },
  {
    value: "lab",
    label: "Lab",
  },
  {
    value: "discussion",
    label: "Discussion",
  },
  {
    value: "seminar",
    label: "Seminar",
  },
  {
    value: "clinical",
    label: "Clinical",
  },
  {
    value: "recitation",
    label: "Recitation",
  },
  {
    value: "other",
    label: "Other",
  },
] as const;

export type ClassMeetingType =
  (typeof CLASS_MEETING_TYPES)[number]["value"];


// =========================================================
// ISO WEEKDAYS
// =========================================================

export const CLASS_WEEKDAYS = [
  {
    value: 1,
    label: "Monday",
    shortLabel: "Mon",
  },
  {
    value: 2,
    label: "Tuesday",
    shortLabel: "Tue",
  },
  {
    value: 3,
    label: "Wednesday",
    shortLabel: "Wed",
  },
  {
    value: 4,
    label: "Thursday",
    shortLabel: "Thu",
  },
  {
    value: 5,
    label: "Friday",
    shortLabel: "Fri",
  },
  {
    value: 6,
    label: "Saturday",
    shortLabel: "Sat",
  },
  {
    value: 7,
    label: "Sunday",
    shortLabel: "Sun",
  },
] as const;

export type ClassWeekday =
  (typeof CLASS_WEEKDAYS)[number]["value"];


// =========================================================
// NORMALIZED CLASS MEETING
// =========================================================

export type ClassMeeting = {
  id: string;

  athleteClassId: string;

  meetingType: ClassMeetingType;

  dayOfWeek: ClassWeekday;

  startTime: string;
  endTime: string;

  location: string | null;

  effectiveStartDate: string;
  effectiveEndDate: string;

  createdAt: string;
  updatedAt: string;
};


// =========================================================
// NORMALIZED ATHLETE CLASS
// =========================================================

export type AthleteClass = {
  id: string;

  teamAthleteId: string;
  teamId: string;
  organizationId: string;
  academicTermId: string;

  courseName: string;
  courseCode: string | null;

  deliveryMode: ClassDeliveryMode;

  notes: string | null;

  meetings: ClassMeeting[];

  createdAt: string;
  updatedAt: string;
};


// =========================================================
// CLASS MEETING INPUT
// =========================================================

export type ClassMeetingInput = {
  meetingType: ClassMeetingType;

  dayOfWeek: ClassWeekday;

  startTime: string;
  endTime: string;

  location: string;

  effectiveStartDate: string;
  effectiveEndDate: string;
};


// =========================================================
// CLASS INPUT TYPES
// =========================================================

export type CreateAthleteClassInput = {
  teamAthleteId: string;

  academicTermId: string;

  courseName: string;
  courseCode: string;

  deliveryMode: ClassDeliveryMode;

  notes: string;

  meetings: ClassMeetingInput[];
};

export type UpdateAthleteClassInput =
  Omit<CreateAthleteClassInput, "teamAthleteId"> & {
    classId: string;
  };


// =========================================================
// DATABASE MEETING PAYLOAD
// =========================================================

export type ClassMeetingPayload = {
  meeting_type: ClassMeetingType;

  day_of_week: ClassWeekday;

  start_time: string;
  end_time: string;

  location: string | null;

  effective_start_date: string;
  effective_end_date: string;
};


// =========================================================
// SUMMARY TYPES
// =========================================================

export type ClassScheduleSummary = {
  totalCourses: number;

  scheduledCourses: number;
  asynchronousCourses: number;

  totalMeetings: number;

  totalRecurringMinutes: number;

  athletesWithClasses: number;
};

export type AthleteClassSchedule = {
  teamAthleteId: string;

  academicTermId: string;

  classes: AthleteClass[];

  summary: ClassScheduleSummary;
};


// =========================================================
// CALENDAR MEETING TYPE
// =========================================================

export type ClassCalendarMeeting =
  ClassMeeting & {
    courseName: string;

    courseCode: string | null;

    deliveryMode: ClassDeliveryMode;

    teamAthleteId: string;

    academicTermId: string;
  };


// =========================================================
// TYPE GUARDS
// =========================================================

export function isClassDeliveryMode(
  value: unknown
): value is ClassDeliveryMode {
  return CLASS_DELIVERY_MODES.some(
    (mode) => mode.value === value
  );
}

export function isClassMeetingType(
  value: unknown
): value is ClassMeetingType {
  return CLASS_MEETING_TYPES.some(
    (type) => type.value === value
  );
}

export function isClassWeekday(
  value: unknown
): value is ClassWeekday {
  return CLASS_WEEKDAYS.some(
    (day) => day.value === value
  );
}


// =========================================================
// FORMATTING FUNCTIONS
// =========================================================

export function formatClassDeliveryMode(
  value: ClassDeliveryMode
): string {
  return (
    CLASS_DELIVERY_MODES.find(
      (mode) => mode.value === value
    )?.label ?? value
  );
}

export function formatClassMeetingType(
  value: ClassMeetingType
): string {
  return (
    CLASS_MEETING_TYPES.find(
      (type) => type.value === value
    )?.label ?? value
  );
}

export function formatClassWeekday(
  value: ClassWeekday,
  short = false
): string {
  const weekday = CLASS_WEEKDAYS.find(
    (day) => day.value === value
  );

  if (!weekday) {
    return String(value);
  }

  return short
    ? weekday.shortLabel
    : weekday.label;
}


// =========================================================
// TIME UTILITIES
// =========================================================

export function classTimeToSeconds(
  value: string
): number {
  const match = value.match(
    /^(\d{2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?$/
  );

  if (!match) {
    throw new Error(
      `Invalid class time: ${value}`
    );
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);

  if (
    hours > 24 ||
    minutes >= 60 ||
    seconds >= 60 ||
    (
      hours === 24 &&
      (minutes !== 0 || seconds !== 0)
    )
  ) {
    throw new Error(
      `Invalid class time: ${value}`
    );
  }

  return (
    hours * 3600 +
    minutes * 60 +
    seconds
  );
}

export function classTimeToMinutes(
  value: string
): number {
  return classTimeToSeconds(value) / 60;
}

export function formatClassTime(
  value: string
): string {
  const totalMinutes = Math.floor(
    classTimeToMinutes(value)
  );

  const hours =
    Math.floor(totalMinutes / 60) % 24;

  const minutes = totalMinutes % 60;

  const period = hours >= 12 ? "PM" : "AM";

  const displayHour = hours % 12 || 12;

  return `${displayHour}:${String(
    minutes
  ).padStart(2, "0")} ${period}`;
}

export function formatClassTimeRange(
  startTime: string,
  endTime: string
): string {
  return `${formatClassTime(
    startTime
  )} – ${formatClassTime(endTime)}`;
}

export function getClassMeetingDuration(
  meeting: Pick<
    ClassMeeting,
    "startTime" | "endTime"
  >
): number {
  return Math.max(
    0,
    classTimeToMinutes(meeting.endTime) -
      classTimeToMinutes(meeting.startTime)
  );
}

export function formatClassDuration(
  totalMinutes: number
): string {
  const roundedMinutes = Math.max(
    0,
    Math.round(totalMinutes)
  );

  const hours = Math.floor(
    roundedMinutes / 60
  );

  const minutes = roundedMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}


// =========================================================
// RECURRING DATE UTILITIES
// =========================================================

export function getISOWeekday(
  date: string
): ClassWeekday {
  const parsedDate = new Date(
    `${date}T00:00:00Z`
  );

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new Error(
      `Invalid calendar date: ${date}`
    );
  }

  const weekday = parsedDate.getUTCDay();

  return (
    weekday === 0 ? 7 : weekday
  ) as ClassWeekday;
}

export function isClassMeetingOnDate(
  meeting: ClassMeeting,
  date: string
): boolean {
  const weekday = getISOWeekday(date);

  return (
    date >= meeting.effectiveStartDate &&
    date <= meeting.effectiveEndDate &&
    weekday === meeting.dayOfWeek
  );
}


// =========================================================
// DATABASE PAYLOAD CONVERSION
// =========================================================

export function toClassMeetingPayload(
  meeting: ClassMeetingInput
): ClassMeetingPayload {
  return {
    meeting_type: meeting.meetingType,

    day_of_week: meeting.dayOfWeek,

    start_time: meeting.startTime,
    end_time: meeting.endTime,

    location:
      meeting.location.trim() || null,

    effective_start_date:
      meeting.effectiveStartDate,

    effective_end_date:
      meeting.effectiveEndDate,
  };
}

export function toClassMeetingPayloads(
  meetings: ClassMeetingInput[]
): ClassMeetingPayload[] {
  return meetings.map(
    toClassMeetingPayload
  );
}


// =========================================================
// CALENDAR UTILITIES
// =========================================================

export function getClassCalendarMeetings(
  classes: AthleteClass[]
): ClassCalendarMeeting[] {
  return classes
    .flatMap((athleteClass) =>
      athleteClass.meetings.map(
        (meeting) => ({
          ...meeting,

          courseName:
            athleteClass.courseName,

          courseCode:
            athleteClass.courseCode,

          deliveryMode:
            athleteClass.deliveryMode,

          teamAthleteId:
            athleteClass.teamAthleteId,

          academicTermId:
            athleteClass.academicTermId,
        })
      )
    )
    .sort(
      (a, b) =>
        a.dayOfWeek - b.dayOfWeek ||
        classTimeToSeconds(a.startTime) -
          classTimeToSeconds(b.startTime) ||
        a.courseName.localeCompare(
          b.courseName
        ) ||
        a.id.localeCompare(b.id)
    );
}

export function getClassMeetingsForDate(
  classes: AthleteClass[],
  date: string
): ClassCalendarMeeting[] {
  return getClassCalendarMeetings(
    classes
  ).filter((meeting) =>
    isClassMeetingOnDate(meeting, date)
  );
}


// =========================================================
// SUMMARY UTILITIES
// =========================================================

export function getClassScheduleSummary(
  classes: AthleteClass[]
): ClassScheduleSummary {
  const athleteIds = new Set<string>();

  let scheduledCourses = 0;
  let asynchronousCourses = 0;
  let totalMeetings = 0;
  let totalRecurringMinutes = 0;

  for (const athleteClass of classes) {
    athleteIds.add(
      athleteClass.teamAthleteId
    );

    if (
      athleteClass.deliveryMode ===
      "online_asynchronous"
    ) {
      asynchronousCourses++;
    } else {
      scheduledCourses++;
    }

    totalMeetings +=
      athleteClass.meetings.length;

    for (
      const meeting of athleteClass.meetings
    ) {
      totalRecurringMinutes +=
        getClassMeetingDuration(meeting);
    }
  }

  return {
    totalCourses: classes.length,

    scheduledCourses,
    asynchronousCourses,

    totalMeetings,
    totalRecurringMinutes,

    athletesWithClasses: athleteIds.size,
  };
}