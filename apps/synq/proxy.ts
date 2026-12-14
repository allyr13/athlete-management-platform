import {
  NextResponse,
  type NextRequest,
} from "next/server";

import {
  updateSession,
} from "@repo/supabase/proxy";

const protectedRoutes = [
  "/dashboard",
  "/onboarding",
  "/organizations",
  "/teams",
  "/roster",
  "/class-schedules",
  "/availability",
  "/practice-groups",
  "/schedule",
  "/settings",
  "/access",
];

export async function proxy(
  request: NextRequest
) {
  const { user, response } =
    await updateSession(request);

  const pathname = request.nextUrl.pathname;

  const isProtectedRoute =
    protectedRoutes.some(
      (route) =>
        pathname === route ||
        pathname.startsWith(`${route}/`)
    );

  if (isProtectedRoute && !user) {
    const redirectUrl = request.nextUrl.clone();

    redirectUrl.pathname = "/login";
    redirectUrl.search = "";

    const redirectResponse =
      NextResponse.redirect(redirectUrl);

    response.cookies.getAll().forEach(
      (cookie) => {
        redirectResponse.cookies.set(cookie);
      }
    );

    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};