import { Users } from "lucide-react";

import {
  AddAthleteDialog,
} from "./add-athlete-dialog";

type RosterEmptyStateProps = {
  teamId: string;
  teamName: string;
  canCreate: boolean;
};

export function RosterEmptyState({
  teamId,
  teamName,
  canCreate,
}: RosterEmptyStateProps) {

  return (

    <div className="flex min-h-80 flex-col items-center justify-center px-6 py-12 text-center">

      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-soft">

        <Users className="h-10 w-10 text-primary" />

      </div>

      <h3 className="mt-5 text-lg font-semibold">

        No athletes on your roster yet

      </h3>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">

        {canCreate
          ? `Start building the ${teamName} roster by adding your athletes. Their information will be used throughout SynQ for class schedules, availability, and practice planning.`
          : `There are currently no athletes assigned to ${teamName}. Contact a coach or administrator to add athletes.`}

      </p>

      {canCreate && (

        <div className="mt-6">

          <AddAthleteDialog
            teamId={teamId}
            teamName={teamName}
            triggerLabel="Add your first athlete"
          />

        </div>

      )}

    </div>

  );
}