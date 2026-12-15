import {
  CLASS_WEEKDAYS,
  classTimeToSeconds,
  getISOWeekday,
  formatClassDuration,
} from "@repo/supabase/types/class-schedules";

import type {
  ClassWeekday,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteAvailability,
  AvailabilityType,
  AvailabilityRecurrenceType,
  AvailabilityPriority,
} from "@repo/supabase/types/athlete-availability";

import {
  isValidClassDate,
  isValidClassTime,
  hasWeekdayOccurrence,
} from "./class-schedule-validation";

import {
  createEmptyAvailabilityForm,
  getAvailabilityFormValues,
  createAvailabilityFormSchema,
  updateAvailabilityFormSchema,
} from "./athlete-availability-validation";

import type {
  CreateAvailabilityFormValues,
  UpdateAvailabilityFormValues,
} from "./athlete-availability-validation";


// =========================================================
// CONSTANTS
// =========================================================

export const DEFAULT_AVAILABILITY_START_TIME =
  "09:00";

export const DEFAULT_AVAILABILITY_END_TIME =
  "10:00";

export const DEFAULT_AVAILABILITY_PRIORITY:
  AvailabilityPriority = 3;


// =========================================================
// FORM MODE
// =========================================================

export type AvailabilityFormMode =
  | "create"
  | "edit";


// =========================================================
// UNIFIED FORM VALUES
// =========================================================

export type AvailabilityFormValues =
  CreateAvailabilityFormValues;


// =========================================================
// FORM SUMMARY
// =========================================================

export type AvailabilityFormSummary = {
  recordsToSave: number;

  selectedWeekdays: number;

  durationMinutes: number;

  durationLabel: string;

  occurrences: number;

  totalMinutes: number;

  isHardConstraint: boolean;
};


// =========================================================
// VALIDATION RESULT
// =========================================================

export type AvailabilityFormValidationResult =

  | {
      success: true;
    }

  | {
      success: false;
      error: string;
    };


// =========================================================
// NORMALIZE WEEKDAYS
// =========================================================

export function normalizeAvailabilityWeekdays(
  days: ClassWeekday[]
): ClassWeekday[] {

  return Array.from(
    new Set(days)
  ).sort(
    (a, b) => a - b
  );

}


// =========================================================
// GET AVAILABLE WEEKDAYS
// =========================================================

export function getAvailableAvailabilityWeekdays(

  startDate: string,

  endDate: string

): ClassWeekday[] {

  if (

    !isValidClassDate(startDate) ||

    !isValidClassDate(endDate) ||

    endDate < startDate

  ) {

    return [];

  }

  return CLASS_WEEKDAYS

    .filter(
      (day) =>
        hasWeekdayOccurrence(
          day.value,
          startDate,
          endDate
        )
    )

    .map(
      (day) => day.value
    );

}


// =========================================================
// GET DEFAULT WEEKDAY
// =========================================================

export function getDefaultAvailabilityWeekday(

  startDate: string,

  endDate: string

): ClassWeekday | null {

  const availableDays =
    getAvailableAvailabilityWeekdays(
      startDate,
      endDate
    );

  if (availableDays.length === 0) {

    return null;

  }

  const startWeekday =
    getISOWeekday(
      startDate
    );

  if (
    availableDays.includes(
      startWeekday
    )
  ) {

    return startWeekday;

  }

  return availableDays[0] ?? null;

}


// =========================================================
// CREATE INITIAL FORM
// =========================================================

export function createInitialAvailabilityForm(
  defaultDate: string
): AvailabilityFormValues {

  return createEmptyAvailabilityForm(
    defaultDate
  );

}


// =========================================================
// CREATE EDIT FORM
// =========================================================

export function createEditAvailabilityForm(
  availability: AthleteAvailability
): AvailabilityFormValues {

  const {
    dayOfWeek,
    ...values
  } = getAvailabilityFormValues(
    availability
  );

  return {

    ...values,

    daysOfWeek:

      dayOfWeek === null

        ? []

        : [dayOfWeek],

  };

}


// =========================================================
// CONVERT TO CREATE VALUES
// =========================================================

export function toCreateAvailabilityFormValues(
  values: AvailabilityFormValues
): CreateAvailabilityFormValues {

  return {

    ...values,

    daysOfWeek:

      values.recurrenceType === "weekly"

        ? normalizeAvailabilityWeekdays(
            values.daysOfWeek
          )

        : [],

    startTime:

      values.isAllDay

        ? null

        : values.startTime,

    endTime:

      values.isAllDay

        ? null

        : values.endTime,

    priority:

      values.availabilityType === "unavailable"

        ? DEFAULT_AVAILABILITY_PRIORITY

        : values.priority,

  };

}


// =========================================================
// CONVERT TO UPDATE VALUES
// =========================================================

export function toUpdateAvailabilityFormValues(
  values: AvailabilityFormValues
): UpdateAvailabilityFormValues {

  const {
    daysOfWeek,
    ...normalizedValues
  } = toCreateAvailabilityFormValues(
    values
  );

  return {

    ...normalizedValues,

    dayOfWeek:

      normalizedValues.recurrenceType === "weekly"

        ? daysOfWeek[0] ?? null

        : null,

  };

}


// =========================================================
// UPDATE AVAILABILITY TYPE
// =========================================================

export function updateAvailabilityType(

  values: AvailabilityFormValues,

  availabilityType: AvailabilityType

): AvailabilityFormValues {

  return {

    ...values,

    availabilityType,

    priority:

      availabilityType === "unavailable"

        ? DEFAULT_AVAILABILITY_PRIORITY

        : values.priority,

  };

}


// =========================================================
// UPDATE RECURRENCE TYPE
// =========================================================

export function updateAvailabilityRecurrence(

  values: AvailabilityFormValues,

  recurrenceType: AvailabilityRecurrenceType,

  mode: AvailabilityFormMode = "create"

): AvailabilityFormValues {

  if (
    recurrenceType ===
    values.recurrenceType
  ) {

    return values;

  }


  // ONE-TIME RECURRENCE

  if (recurrenceType === "one_time") {

    return {

      ...values,

      recurrenceType,

      daysOfWeek: [],

      effectiveEndDate:
        values.effectiveStartDate,

    };

  }


  // DAILY RECURRENCE

  if (recurrenceType === "daily") {

    return {

      ...values,

      recurrenceType,

      daysOfWeek: [],

    };

  }


  // WEEKLY RECURRENCE

  const availableDays =
    getAvailableAvailabilityWeekdays(

      values.effectiveStartDate,

      values.effectiveEndDate

    );

  let selectedDays =
    normalizeAvailabilityWeekdays(

      values.daysOfWeek.filter(
        (day) =>
          availableDays.includes(day)
      )

    );


  // INITIALIZE DEFAULT WEEKDAY

  if (selectedDays.length === 0) {

    const defaultDay =
      getDefaultAvailabilityWeekday(

        values.effectiveStartDate,

        values.effectiveEndDate

      );

    if (defaultDay !== null) {

      selectedDays = [defaultDay];

    }

  }


  // EDIT MODE SUPPORTS ONE WEEKDAY

  if (mode === "edit") {

    selectedDays =
      selectedDays.slice(0, 1);

  }

  return {

    ...values,

    recurrenceType,

    daysOfWeek:
      selectedDays,

  };

}


// =========================================================
// TOGGLE WEEKDAY
// =========================================================

export function toggleAvailabilityWeekday(

  values: AvailabilityFormValues,

  day: ClassWeekday,

  mode: AvailabilityFormMode = "create"

): AvailabilityFormValues {

  if (
    values.recurrenceType !== "weekly"
  ) {

    return values;

  }


  // ALLOW REMOVAL OF EXISTING SELECTION

  if (
    values.daysOfWeek.includes(day)
  ) {

    return {

      ...values,

      daysOfWeek:
        values.daysOfWeek.filter(
          (selectedDay) =>
            selectedDay !== day
        ),

    };

  }


  // VERIFY WEEKDAY OCCURS IN DATE RANGE

  const availableDays =
    getAvailableAvailabilityWeekdays(

      values.effectiveStartDate,

      values.effectiveEndDate

    );

  if (
    !availableDays.includes(day)
  ) {

    return values;

  }


  // SINGLE WEEKDAY EDITING

  if (mode === "edit") {

    return {

      ...values,

      daysOfWeek: [day],

    };

  }


  // MULTIPLE WEEKDAY CREATION

  return {

    ...values,

    daysOfWeek:
      normalizeAvailabilityWeekdays([

        ...values.daysOfWeek,

        day,

      ]),

  };

}


// =========================================================
// SELECT ALL AVAILABLE WEEKDAYS
// =========================================================

export function selectAllAvailabilityWeekdays(
  values: AvailabilityFormValues
): AvailabilityFormValues {

  if (
    values.recurrenceType !== "weekly"
  ) {

    return values;

  }

  return {

    ...values,

    daysOfWeek:
      getAvailableAvailabilityWeekdays(

        values.effectiveStartDate,

        values.effectiveEndDate

      ),

  };

}


// =========================================================
// CLEAR WEEKDAYS
// =========================================================

export function clearAvailabilityWeekdays(
  values: AvailabilityFormValues
): AvailabilityFormValues {

  return {

    ...values,

    daysOfWeek: [],

  };

}


// =========================================================
// UPDATE ALL-DAY CONFIGURATION
// =========================================================

export function updateAvailabilityAllDay(

  values: AvailabilityFormValues,

  isAllDay: boolean

): AvailabilityFormValues {

  if (
    isAllDay === values.isAllDay
  ) {

    return values;

  }

  if (isAllDay) {

    return {

      ...values,

      isAllDay: true,

      startTime: null,

      endTime: null,

    };

  }

  return {

    ...values,

    isAllDay: false,

    startTime:
      DEFAULT_AVAILABILITY_START_TIME,

    endTime:
      DEFAULT_AVAILABILITY_END_TIME,

  };

}


// =========================================================
// RECONCILE WEEKDAY SELECTION
// =========================================================

function reconcileAvailabilityWeekdays(

  values: AvailabilityFormValues,

  mode: AvailabilityFormMode

): AvailabilityFormValues {

  if (
    values.recurrenceType !== "weekly"
  ) {

    return {

      ...values,

      daysOfWeek: [],

    };

  }


  // PRESERVE SELECTION DURING INVALID DATE INPUT

  if (

    !isValidClassDate(
      values.effectiveStartDate
    ) ||

    !isValidClassDate(
      values.effectiveEndDate
    ) ||

    values.effectiveEndDate <
      values.effectiveStartDate

  ) {

    return values;

  }


  // REMOVE WEEKDAYS OUTSIDE DATE RANGE

  const availableDays =
    getAvailableAvailabilityWeekdays(

      values.effectiveStartDate,

      values.effectiveEndDate

    );

  const selectedDays =
    normalizeAvailabilityWeekdays(

      values.daysOfWeek.filter(
        (day) =>
          availableDays.includes(day)
      )

    );

  return {

    ...values,

    daysOfWeek:

      mode === "edit"

        ? selectedDays.slice(0, 1)

        : selectedDays,

  };

}


// =========================================================
// UPDATE EFFECTIVE START DATE
// =========================================================

export function updateAvailabilityStartDate(

  values: AvailabilityFormValues,

  startDate: string,

  mode: AvailabilityFormMode = "create"

): AvailabilityFormValues {

  let endDate =
    values.effectiveEndDate;


  // ONE-TIME RULES SHARE ONE DATE

  if (
    values.recurrenceType === "one_time"
  ) {

    endDate = startDate;

  }


  // PREVENT REVERSED DATE RANGE

  else if (

    isValidClassDate(startDate) &&

    (

      !isValidClassDate(endDate) ||

      endDate < startDate

    )

  ) {

    endDate = startDate;

  }

  return reconcileAvailabilityWeekdays(

    {

      ...values,

      effectiveStartDate:
        startDate,

      effectiveEndDate:
        endDate,

    },

    mode

  );

}


// =========================================================
// UPDATE EFFECTIVE END DATE
// =========================================================

export function updateAvailabilityEndDate(

  values: AvailabilityFormValues,

  endDate: string,

  mode: AvailabilityFormMode = "create"

): AvailabilityFormValues {

  if (
    values.recurrenceType === "one_time"
  ) {

    return values;

  }

  return reconcileAvailabilityWeekdays(

    {

      ...values,

      effectiveEndDate:
        endDate,

    },

    mode

  );

}


// =========================================================
// APPLY EFFECTIVE DATE RANGE
// =========================================================

export function applyAvailabilityDateRange(

  values: AvailabilityFormValues,

  startDate: string,

  endDate: string,

  mode: AvailabilityFormMode = "create"

): AvailabilityFormValues {

  return reconcileAvailabilityWeekdays(

    {

      ...values,

      effectiveStartDate:
        startDate,

      effectiveEndDate:

        values.recurrenceType === "one_time"

          ? startDate

          : endDate,

    },

    mode

  );

}


// =========================================================
// GET DURATION IN MINUTES
// =========================================================

export function getAvailabilityFormDuration(
  values: AvailabilityFormValues
): number {

  if (values.isAllDay) {

    return 1440;

  }

  if (

    values.startTime === null ||

    values.endTime === null ||

    !isValidClassTime(
      values.startTime
    ) ||

    !isValidClassTime(
      values.endTime
    )

  ) {

    return 0;

  }

  const startSeconds =
    classTimeToSeconds(
      values.startTime
    );

  const endSeconds =
    classTimeToSeconds(
      values.endTime
    );

  return Math.max(

    0,

    (endSeconds - startSeconds) / 60

  );

}


// =========================================================
// GET DATE RANGE LENGTH
// =========================================================

function getInclusiveDateCount(

  startDate: string,

  endDate: string

): number {

  if (

    !isValidClassDate(startDate) ||

    !isValidClassDate(endDate) ||

    endDate < startDate

  ) {

    return 0;

  }

  const start =
    Date.parse(
      `${startDate}T00:00:00Z`
    );

  const end =
    Date.parse(
      `${endDate}T00:00:00Z`
    );

  const millisecondsPerDay =
    24 * 60 * 60 * 1000;

  return (

    Math.floor(

      (end - start) /
      millisecondsPerDay

    ) + 1

  );

}


// =========================================================
// COUNT WEEKDAY OCCURRENCES
// =========================================================

function countWeekdayOccurrences(

  weekday: ClassWeekday,

  startDate: string,

  endDate: string

): number {

  const totalDays =
    getInclusiveDateCount(

      startDate,

      endDate

    );

  if (totalDays === 0) {

    return 0;

  }

  const startWeekday =
    getISOWeekday(
      startDate
    );

  const firstOccurrenceOffset =

    (
      weekday -
      startWeekday +
      7
    ) % 7;

  if (
    firstOccurrenceOffset >= totalDays
  ) {

    return 0;

  }

  return (

    1 +

    Math.floor(

      (
        totalDays -
        1 -
        firstOccurrenceOffset
      ) / 7

    )

  );

}


// =========================================================
// COUNT TOTAL OCCURRENCES
// =========================================================

export function getAvailabilityOccurrenceCount(
  values: AvailabilityFormValues
): number {

  const totalDays =
    getInclusiveDateCount(

      values.effectiveStartDate,

      values.effectiveEndDate

    );

  if (totalDays === 0) {

    return 0;

  }

  switch (values.recurrenceType) {

    case "one_time":

      return totalDays === 1

        ? 1

        : 0;


    case "daily":

      return totalDays;


    case "weekly":

      return normalizeAvailabilityWeekdays(
        values.daysOfWeek
      ).reduce(

        (total, weekday) =>

          total +

          countWeekdayOccurrences(

            weekday,

            values.effectiveStartDate,

            values.effectiveEndDate

          ),

        0

      );

  }

}


// =========================================================
// GET FORM SUMMARY
// =========================================================

export function getAvailabilityFormSummary(

  values: AvailabilityFormValues,

  mode: AvailabilityFormMode = "create"

): AvailabilityFormSummary {

  const selectedWeekdays =

    values.recurrenceType === "weekly"

      ? normalizeAvailabilityWeekdays(
          values.daysOfWeek
        ).length

      : 0;

  const durationMinutes =
    getAvailabilityFormDuration(
      values
    );

  const occurrences =
    getAvailabilityOccurrenceCount(
      values
    );

  const recordsToSave =

    mode === "edit"

      ? 1

      : values.recurrenceType === "weekly"

        ? selectedWeekdays

        : 1;

  return {

    recordsToSave,

    selectedWeekdays,

    durationMinutes,

    durationLabel:

      values.isAllDay

        ? "All day"

        : formatClassDuration(
            durationMinutes
          ),

    occurrences,

    totalMinutes:
      durationMinutes * occurrences,

    isHardConstraint:
      values.availabilityType ===
      "unavailable",

  };

}


// =========================================================
// VALIDATE UNIFIED FORM
// =========================================================

export function validateAvailabilityForm(

  values: AvailabilityFormValues,

  mode: AvailabilityFormMode

): AvailabilityFormValidationResult {

  if (mode === "edit") {

    if (

      values.recurrenceType === "weekly" &&

      values.daysOfWeek.length !== 1

    ) {

      return {

        success: false,

        error:
          "Select exactly one weekday when editing an availability rule.",

      };

    }

    const parsed =
      updateAvailabilityFormSchema.safeParse(

        toUpdateAvailabilityFormValues(
          values
        )

      );

    if (!parsed.success) {

      return {

        success: false,

        error:
          parsed.error.issues[0]?.message ??
          "Invalid availability information.",

      };

    }

    return {
      success: true,
    };

  }


  // CREATE VALIDATION

  const parsed =
    createAvailabilityFormSchema.safeParse(

      toCreateAvailabilityFormValues(
        values
      )

    );

  if (!parsed.success) {

    return {

      success: false,

      error:
        parsed.error.issues[0]?.message ??
        "Invalid availability information.",

    };

  }

  return {
    success: true,
  };

}