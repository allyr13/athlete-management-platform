import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@repo/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { user, response } = await updateSession(request);

  const pathname = request.nextUrl.pathname;

  const protectedRoutes = [
    "/dashboard",
    "/onboarding",
    "/teams",
    "/roster",
    "/schedule",
    "/availability",
    "/settings",
  ];

  const isProtectedRoute = protectedRoutes.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );

  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone();

    url.pathname = "/login";
    url.search = "";

    const redirectResponse = NextResponse.redirect(url);

    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });

    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};