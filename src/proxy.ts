import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function proxy(request: NextRequest) {
  // 1. Run next-intl locale routing first
  const intlResponse = intlMiddleware(request);

  // 2. Protect /[locale]/dashboard/* routes (except /login)
  const { pathname } = request.nextUrl;
  const isDashboardRoute = /^\/(?:ar|en|id)\/dashboard/.test(pathname);
  const isLoginRoute = /^\/(?:ar|en|id)\/dashboard\/login/.test(pathname);

  if (isDashboardRoute && !isLoginRoute) {
    // Check Supabase session
    let response = intlResponse ?? NextResponse.next({ request });

    const supabase = createServerClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookiesToSet) => {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      // Determine locale from path
      const locale = pathname.split("/")[1] ?? "ar";
      const loginUrl = new URL(`/${locale}/dashboard/login`, request.url);
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  return intlResponse;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
