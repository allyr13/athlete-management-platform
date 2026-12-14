import {
  NextResponse,
  type NextRequest,
} from "next/server";

import {
  updateSession,
} from "@repo/supabase/proxy";


const PROTECTED_ROUTES = [
  "/dashboard",
  "/onboarding",
  "/organizations",
  "/teams",
  "/roster",
  "/academic-terms",
  "/class-schedules",
  "/availability",
  "/practice-groups",
  "/schedule",
  "/settings",
  "/access",
];


function isProtectedRoute(
  pathname: string
): boolean {
  return PROTECTED_ROUTES.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );
}


export async function proxy(
  request: NextRequest
) {
  const {
    user,
    response,
  } = await updateSession(request);

  const pathname =
    request.nextUrl.pathname;


  if (
    !user &&
    isProtectedRoute(pathname)
  ) {
    const url =
      request.nextUrl.clone();

    url.pathname = "/login";
    url.search = "";

    const redirectResponse =
      NextResponse.redirect(url);


    // Preserve refreshed Supabase session cookies.

    response.cookies
      .getAll()
      .forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });

    return redirectResponse;
  }


  return response;
}


export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/organizations/:path*",
    "/teams/:path*",
    "/roster/:path*",
    "/academic-terms/:path*",
    "/class-schedules/:path*",
    "/availability/:path*",
    "/practice-groups/:path*",
    "/schedule/:path*",
    "/settings/:path*",
    "/access/:path*",
  ],
};