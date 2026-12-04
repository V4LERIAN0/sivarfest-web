import Link from "next/link";
import { VenueLink } from "@/components/public/VenueLink";
import { getPublicCompetition } from "@/features/competitions/competitions.api";

export default async function AdminCompetitionsPage() {
  const competition = await getPublicCompetition();
  const root = `/admin/competitions/${competition.id}`;
  const date = competition.eventDate && new Intl.DateTimeFormat("es-SV", {
    dateStyle: "long", timeZone: "UTC",
  }).format(new Date(competition.eventDate + "T12:00:00Z"));

  return (
    <div>
      <h1 className="text-4xl font-black">Competencias</h1>
      <article className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div>
          <h2 className="text-xl font-bold">{competition.name}</h2>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300">
            {date && <time dateTime={competition.eventDate!}>{date}</time>}
            <VenueLink name={competition.locationName} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-bold">
          <Link className="rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800" href={root + "/settings"}>Configurar competencia</Link>
          <Link className="rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800" href={root + "/events"}>Ver WODs</Link>
        </div>
      </article>
    </div>
  );
}
