import type { Metadata } from "next";

import Link from "next/link";

import { notFound } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import {
  getSynQRosterAthlete,
} from "../../../../lib/roster";

import {
  AthleteProfile,
} from "../../../../components/roster/athlete-profile";

// =========================================================
// METADATA
// =========================================================

export const metadata: Metadata = {
  title: "Athlete Profile | SynQ",
};

// =========================================================
// TYPES
// =========================================================

type AthleteProfilePageProps = {
  params: Promise<{
    athleteId: string;
  }>;
};

// =========================================================
// UUID VALIDATION
// =========================================================

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// =========================================================
// PAGE
// =========================================================

export default async function AthleteProfilePage({
  params,
}: AthleteProfilePageProps) {

  const { athleteId } = await params;

  if (!UUID_PATTERN.test(athleteId)) {
    notFound();
  }

  const {
    athlete,
    team,
    availablePositions,
    permissions,
  } = await getSynQRosterAthlete(
    athleteId
  );

  return (
    <main className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8">

      {/* BACK NAVIGATION */}

      <Link
        href="/roster"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
      >

        <ArrowLeft className="h-4 w-4" />

        Back to roster

      </Link>

      {/* ATHLETE PROFILE */}

      <AthleteProfile
        athlete={athlete}
        teamId={team.id}
        teamName={team.name}
        canEdit={permissions.canEdit}
        canEditIdentity={
          permissions.canEditIdentity
        }
        canChangeStatus={
          permissions.canChangeStatus
        }
        canManagePositions={
          permissions.canManagePositions
        }
        availablePositions={
          availablePositions
        }
      />

    </main>
  );
}