import { venueMapUrl } from "@/lib/liftmas";

export function VenueLink({ name }: { name?: string | null }) {
  return (
    <a href={venueMapUrl} target="_blank" rel="noopener noreferrer"
      className="underline decoration-current/50 underline-offset-4 hover:text-cyan-300">
      {name || "WodNSivar"}
    </a>
  );
}
