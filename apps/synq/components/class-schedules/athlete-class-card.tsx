import {
  CalendarDays,
  CalendarRange,
  Clock,
  GraduationCap,
  MapPin,
  Monitor,
  StickyNote,
} from "lucide-react";

import {
  formatClassDeliveryMode,
  formatClassMeetingType,
  formatClassWeekday,
  formatClassTimeRange,
  formatClassDuration,
  getClassMeetingDuration,
  classTimeToSeconds,
} from "@repo/supabase/types/class-schedules";

import type {
  AthleteClass,
  ClassMeeting,
  ClassWeekday,
} from "@repo/supabase/types/class-schedules";

import {
  formatAcademicTermDate,
} from "@repo/supabase/types/academic-terms";

import {
  EditAthleteClassDialog,
} from "./edit-athlete-class-dialog";

import {
  DeleteAthleteClassDialog,
} from "./delete-athlete-class-dialog";


// =========================================================
// PROPS
// =========================================================

type AthleteClassCardProps = {
  athleteClass: AthleteClass;

  teamId: string;
  athleteName: string;

  academicTermId: string;
  academicTermName: string;

  termStartDate: string;
  termEndDate: string;

  canEdit: boolean;
  canDelete: boolean;
};


// =========================================================
// DISPLAY MEETING GROUP
// =========================================================

type DisplayMeetingGroup = {
  key: string;
  meeting: ClassMeeting;
  daysOfWeek: ClassWeekday[];
};


// =========================================================
// GROUP MEETINGS FOR DISPLAY
// =========================================================

function getDisplayMeetingGroups(
  meetings: ClassMeeting[]
): DisplayMeetingGroup[] {
  const groups = new Map<
    string,
    DisplayMeetingGroup
  >();

  for (const meeting of meetings) {
    const key = JSON.stringify([
      meeting.meetingType,

      classTimeToSeconds(
        meeting.startTime
      ),

      classTimeToSeconds(
        meeting.endTime
      ),

      meeting.location ?? "",

      meeting.effectiveStartDate,

      meeting.effectiveEndDate,
    ]);

    const existingGroup =
      groups.get(key);

    if (existingGroup) {
      existingGroup.daysOfWeek =
        Array.from(
          new Set([
            ...existingGroup.daysOfWeek,
            meeting.dayOfWeek,
          ])
        ).sort((a, b) => a - b);

      continue;
    }

    groups.set(key, {
      key,

      meeting,

      daysOfWeek: [
        meeting.dayOfWeek,
      ],
    });
  }

  return Array.from(
    groups.values()
  ).sort((a, b) => {
    const dayA =
      a.daysOfWeek[0] ?? 8;

    const dayB =
      b.daysOfWeek[0] ?? 8;

    return (
      dayA - dayB ||

      classTimeToSeconds(
        a.meeting.startTime
      ) -

      classTimeToSeconds(
        b.meeting.startTime
      ) ||

      a.meeting.effectiveStartDate.localeCompare(
        b.meeting.effectiveStartDate
      ) ||

      a.key.localeCompare(b.key)
    );
  });
}


// =========================================================
// COMPONENT
// =========================================================

export function AthleteClassCard({
  athleteClass,

  teamId,
  athleteName,

  academicTermId,
  academicTermName,

  termStartDate,
  termEndDate,

  canEdit,
  canDelete,
}: AthleteClassCardProps) {
  const meetingGroups =
    getDisplayMeetingGroups(
      athleteClass.meetings
    );

  const isAsynchronous =
    athleteClass.deliveryMode ===
    "online_asynchronous";

  const recurringMinutes =
    athleteClass.meetings.reduce(
      (total, meeting) =>
        total +
        getClassMeetingDuration(meeting),

      0
    );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface shadow-sm">

      {/* COURSE HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            {isAsynchronous ? (
              <Monitor className="size-5" />
            ) : (
              <GraduationCap className="size-5" />
            )}
          </div>

          <div className="min-w-0">
            <h3 className="wrap-break-word text-base font-semibold text-foreground">
              {athleteClass.courseName}
            </h3>

            {athleteClass.courseCode && (
              <p className="mt-1 wrap-break-word text-xs font-medium text-muted">
                {athleteClass.courseCode}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
                {formatClassDeliveryMode(
                  athleteClass.deliveryMode
                )}
              </span>

              {!isAsynchronous && (
                <span className="text-xs text-muted">
                  {athleteClass.meetings.length}
                  {" "}recurring{" "}
                  {athleteClass.meetings.length === 1
                    ? "meeting"
                    : "meetings"}
                </span>
              )}
            </div>
          </div>
        </div>


        {/* MANAGEMENT CONTROLS */}

        {(canEdit || canDelete) && (
          <div className="flex shrink-0 items-center gap-2">
            {canEdit && (
              <EditAthleteClassDialog
                athleteClass={athleteClass}
                teamId={teamId}
                athleteName={athleteName}
                academicTermId={academicTermId}
                academicTermName={academicTermName}
                termStartDate={termStartDate}
                termEndDate={termEndDate}
              />
            )}

            {canDelete && (
              <DeleteAthleteClassDialog
                athleteClass={athleteClass}
                teamId={teamId}
                athleteName={athleteName}
                academicTermId={academicTermId}
                academicTermName={academicTermName}
              />
            )}
          </div>
        )}
      </div>


      {/* RECURRING MEETINGS */}

      {meetingGroups.length > 0 && (
        <div className="divide-y divide-border border-t border-border">
          {meetingGroups.map((group) => {
            const meeting =
              group.meeting;

            const meetsEntireTerm =
              meeting.effectiveStartDate ===
                termStartDate &&

              meeting.effectiveEndDate ===
                termEndDate;

            return (
              <div
                key={group.key}
                className="space-y-3 px-4 py-4 sm:px-5"
              >
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        {group.daysOfWeek
                          .map((day) =>
                            formatClassWeekday(
                              day,
                              true
                            )
                          )
                          .join(", ")}
                      </p>

                      <span className="text-xs text-muted">
                        {formatClassMeetingType(
                          meeting.meetingType
                        )}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-foreground">
                      {formatClassTimeRange(
                        meeting.startTime,
                        meeting.endTime
                      )}
                    </p>
                  </div>
                </div>


                {/* LOCATION */}

                {meeting.location && (
                  <div className="flex items-start gap-2 pl-7">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted" />

                    <p className="wrap-break-word text-xs text-muted">
                      {meeting.location}
                    </p>
                  </div>
                )}


                {/* EFFECTIVE DATES */}

                {!meetsEntireTerm && (
                  <div className="flex items-start gap-2 pl-7">
                    <CalendarRange className="mt-0.5 size-3.5 shrink-0 text-warning" />

                    <p className="text-xs text-muted">
                      {formatAcademicTermDate(
                        meeting.effectiveStartDate
                      )}

                      {" – "}

                      {formatAcademicTermDate(
                        meeting.effectiveEndDate
                      )}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}


      {/* ASYNCHRONOUS COURSE */}

      {isAsynchronous &&
        meetingGroups.length === 0 && (
          <div className="border-t border-border px-4 py-4 sm:px-5">
            <div className="flex items-start gap-3 rounded-lg bg-background p-3">
              <Monitor className="mt-0.5 size-4 shrink-0 text-muted" />

              <div>
                <p className="text-sm font-medium text-foreground">
                  No fixed meeting times
                </p>

                <p className="mt-1 text-xs text-muted">
                  This asynchronous course does not
                  create recurring class-time conflicts.
                </p>
              </div>
            </div>
          </div>
        )}


      {/* UNEXPECTED EMPTY MEETING STATE */}

      {!isAsynchronous &&
        meetingGroups.length === 0 && (
          <div className="border-t border-border px-4 py-4 sm:px-5">
            <p className="text-sm text-warning">
              No recurring meetings are configured
              for this course.
            </p>
          </div>
        )}


      {/* COURSE NOTES */}

      {athleteClass.notes && (
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-muted" />

            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">
                Course notes
              </p>

              <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-foreground">
                {athleteClass.notes}
              </p>
            </div>
          </div>
        </div>
      )}


      {/* RECURRING TIME SUMMARY */}

      {meetingGroups.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border bg-background px-4 py-3 text-xs text-muted sm:px-5">
          <Clock className="size-3.5" />

          <span>
            Recurring class time:
          </span>

          <span className="font-semibold text-foreground">
            {formatClassDuration(
              recurringMinutes
            )}
          </span>
        </div>
      )}
    </article>
  );
}