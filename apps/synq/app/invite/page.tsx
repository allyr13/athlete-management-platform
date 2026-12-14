import type { Metadata } from "next";

import {
  createClient,
} from "@repo/supabase/server";

import {
  AuthLayout,
} from "../../components/auth/auth-layout";

import {
  InvitationAcceptance,
} from "../../components/invitations/invitation-acceptance";

export const metadata: Metadata = {
  title: "Staff Invitation | SynQ",

  description:
    "Accept an invitation to join an athletic program.",

  robots: {
    index: false,
    follow: false,
  },
};

export default async function InvitePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <AuthLayout
      title="Join your team"
      description="Accept your invitation to collaborate on SynQ."
    >
      <InvitationAcceptance
        isAuthenticated={Boolean(user)}
        email={user?.email ?? null}
      />
    </AuthLayout>
  );
}