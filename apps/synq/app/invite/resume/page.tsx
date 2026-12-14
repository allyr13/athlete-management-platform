import { redirect } from "next/navigation";

import {
  createClient,
} from "@repo/supabase/server";

import {
  AuthLayout,
} from "../../../components/auth/auth-layout";

import {
  InvitationResume,
} from "../../../components/invitations/invitation-resume";

export default async function InvitationResumePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <AuthLayout
      title="Complete your invitation"
      description="Finish joining your athletic program."
    >
      <InvitationResume />
    </AuthLayout>
  );
}