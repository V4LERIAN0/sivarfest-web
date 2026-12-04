import { basePath } from "./liftmas";
export function athletePhotoUrl(url: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/api/public/athlete-photos/")) {
    return basePath + url;
  }
  return /^https?:\/\//.test(url) || url.startsWith("/") ? url : undefined;
}
