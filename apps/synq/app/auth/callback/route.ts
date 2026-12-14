import {
  NextResponse,
  type NextRequest,
} from "next/server";

import {
  createClient,
} from "@repo/supabase/server";

export async function GET(
  request: NextRequest
) {
  const {
    searchParams,
    origin,
  } = new URL(request.url);

  const code =
    searchParams.get("code");

  const next =
    searchParams.get("next");

  let destination = "/dashboard";

  if (next === "/reset-password") {
    destination = "/reset-password";
  } else if (next === "/invite/resume") {
    destination = "/invite/resume";
  }

  if (code) {
    const supabase =
      await createClient();

    const { error } =
      await supabase.auth.exchangeCodeForSession(
        code
      );

    if (!error) {
      return NextResponse.redirect(
        `${origin}${destination}`
      );
    }
  }

  return NextResponse.redirect(
    `${origin}/auth/error`
  );
}