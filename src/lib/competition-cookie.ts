// Only the competition JWT travels to the competition API, including during SSR.
// Keep duplicate-name ordering aligned with Spring's first-cookie behavior.
export const browserCookie = "liftmas_session";
export const backendCookie =
  process.env.COMPETITION_COOKIE_NAME || "sivarfest_token";

export function competitionCookie(header: string | null) {
  return (header ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(browserCookie + "="))
    .map((part) => backendCookie + part.slice(browserCookie.length))
    .join("; ");
}
