import { NextRequest, NextResponse } from "next/server";
import { hasLocale } from "next-intl";
import { routing } from "./i18n/routing";
import { basePath } from "./lib/liftmas";

// Both locale prefixes are actual App Router routes. Forwarding directly avoids
// a self-proxy through the internal host when the public and Next ports differ.
export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const locale = pathname.split("/")[1];
  if (hasLocale(routing.locales, locale)) {
    const headers = new Headers(request.headers);
    headers.set("X-NEXT-INTL-LOCALE", locale);
    return NextResponse.next({ request: { headers } });
  }
  const destination =
    basePath +
    "/" +
    routing.defaultLocale +
    (pathname === "/" ? "" : pathname) +
    search;
  const target = new URL(destination, request.url);
  const host = request.headers.get("host");
  if (
    host &&
    /^(?:(?:www\.)?wodnsivar\.com|localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(
      host,
    )
  ) {
    target.host = host;
    if (request.headers.get("x-forwarded-proto") === "https")
      target.protocol = "https:";
  }
  return NextResponse.redirect(target, 307);
}
export const config = {
  matcher:
    "/((?!api|auth/session|trpc|_next|_vercel|admin|judge|login|.*\\..*).*)",
};
