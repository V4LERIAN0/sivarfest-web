import Link from "next/link";
import { getAdminCompetitionById } from "@/features/competitions/competitions.api";
import { getAdminEvents } from "@/features/events/events.api";
import { hideEventAction } from "@/features/events/event.actions";

const actionClass = "rounded-lg border border-slate-700 px-3 py-2 text-sm font-bold hover:bg-slate-800";

export default async function AdminEvents({ params }: { params: Promise<{ competitionId: string }> }) {
  const id = Number((await params).competitionId);
  const [competition, events] = await Promise.all([getAdminCompetitionById(id), getAdminEvents(id)]);
  const root = `/admin/competitions/${id}/events`;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">WODs</h1>
          <p className="mt-2 text-slate-400">{competition.name}</p>
        </div>
        <Link href={root + "/new"} className="rounded-xl bg-cyan-500 px-5 py-3 text-sm font-black text-black hover:bg-cyan-400">
          Añadir WOD
        </Link>
      </div>

      <ul className="mt-8 divide-y divide-slate-800 overflow-hidden rounded-2xl border border-slate-800">
        {events.map((event) => (
          <li key={event.id} className="flex flex-wrap items-center justify-between gap-5 p-5">
            <div>
              <h2 className="text-lg font-bold">WOD {event.eventCode}: {event.name}</h2>
              <p className="mt-1 text-sm text-slate-400">
                {event.scoreType === "AMRAP_REPS" ? "Repeticiones totales" : event.scoreType === "MAX_WEIGHT"
                  ? `Peso válido (${event.weightUnit === "POUNDS" ? "lb" : "kg"})` : event.scoreType}
                {event.timeCapSeconds ? `, ${event.timeCapSeconds / 60} min` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link className={actionClass} href={`${root}/${event.id}/scores`}>Resultados por heat</Link>
              <Link className={actionClass} href={`${root}/${event.id}/heats`}>Administrar heats</Link>
              <Link className={actionClass} href={`${root}/${event.id}/edit`}>Editar WOD</Link>
              {event.publicVisible && (
                <form action={async () => { "use server"; await hideEventAction(id, event.id); }}>
                  <button className="rounded-lg border border-red-500/40 px-3 py-2 text-sm font-bold text-red-200 hover:bg-red-500/10">Ocultar WOD</button>
                </form>
              )}
            </div>
          </li>
        ))}
        {events.length === 0 && <li className="p-5 text-slate-400">Aún no hay WODs.</li>}
      </ul>
    </div>
  );
}
