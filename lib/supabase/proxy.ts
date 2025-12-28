import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );
  const isArnavAdminRoute =
    request.nextUrl.pathname === "/admin/create-code/arnav-link";

  // Validate secret query param
  if (isArnavAdminRoute) {
    const allow = request.nextUrl.searchParams.get("allow");
    if (allow === "abcdefghijklmno") {
      // Bypass all auth checks
      return NextResponse.next();
    } else {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
  }
  // IMPORTANT: keep getClaims() immediately after createServerClient
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  // Keep your original minimal redirects
  if (!user && !request.nextUrl.pathname.startsWith("/auth")) {
    if (request.nextUrl.pathname.startsWith("/onboarding")) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    return NextResponse.redirect(url);
  }
  if (user && request.nextUrl.pathname.startsWith("/auth")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // NEW (minimal): if user is authenticated and NOT on /auth or /onboarding,
  // check profiles.onboarding_completed and redirect to /onboarding if false.
  if (user && !request.nextUrl.pathname.startsWith("/auth")) {
    // Avoid redirect loop: skip check when already on /onboarding
    if (!request.nextUrl.pathname.startsWith("/onboarding")) {
      try {
        const userId = user.sub ?? user.user_id ?? null;
        if (userId) {
          const { data: profileData, error: profileErr } = await supabase
            .from("profiles")
            .select("onboarding_completed")
            .eq("id", userId)
            .limit(1)
            .maybeSingle();
          if (profileErr) {
            console.error("Middleware: error fetching profile:", profileErr);
          } else {
            const completed = profileData?.onboarding_completed ?? false;
            if (!completed) {
              const url = request.nextUrl.clone();
              url.pathname = "/onboarding";
              return NextResponse.redirect(url);
            }
          }
        }
      } catch (err) {
        console.error("Middleware: unexpected error checking onboarding:", err);
        // do not block access on unexpected errors — fall through
      }
    }
    if (request.nextUrl.pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
  }
  return supabaseResponse;
}
