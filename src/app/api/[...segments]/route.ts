import { getServerApiUrl } from "@/lib/api-url";
import { basePath } from "@/lib/liftmas";
import {
  backendCookie,
  browserCookie,
  competitionCookie,
} from "@/lib/competition-cookie";

export const dynamic = "force-dynamic";

async function forward(
  request: Request,
  context: { params: Promise<{ segments: string[] }> },
) {
  const { segments } = await context.params;
  if (
    segments.some(
      (part) => !/^[\w.-]+$/.test(part) || part === "." || part === "..",
    )
  ) {
    return new Response(null, { status: 400 });
  }
  const url = new URL(
    getServerApiUrl() + "/" + segments.map(encodeURIComponent).join("/"),
  );
  url.search = new URL(request.url).search;
  const headers = new Headers({
    cookie: competitionCookie(request.headers.get("cookie")),
  });
  const type = request.headers.get("content-type");
  if (type) headers.set("content-type", type);
  const upstream = await fetch(url, {
    method: request.method,
    headers,
    redirect: "manual",
    cache: "no-store",
    body:
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await request.arrayBuffer(),
  });
  const result = new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Cookie",
  });
  for (const name of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) result.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    if (!cookie.startsWith(backendCookie + "=")) continue;
    const scoped = (browserCookie + cookie.slice(backendCookie.length)).replace(
      /;\s*(?:path|domain)=[^;]*/gi,
      "",
    );
    result.append("set-cookie", scoped + "; Path=" + basePath);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: result,
  });
}
export {
  forward as GET,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
};
