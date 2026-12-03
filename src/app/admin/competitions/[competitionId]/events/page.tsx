import { getAdminCompetitionById } from "@/features/competitions/competitions.api";
import { getAdminEvents } from "@/features/events/events.api";
import { hideEventAction } from "@/features/events/event.actions";
import Link from "next/link";

export default async function AdminEvents({params}: {params: Promise<{competitionId:string}>}) {
  const id=Number((await params).competitionId);
  const [competition,events]=await Promise.all([getAdminCompetitionById(id),getAdminEvents(id)]);
  const root=`/admin/competitions/${id}`;
  return <div className="mx-auto max-w-5xl">
    <p className="sivar-kicker">{competition.name} · Administración</p>
    <h1 className="sivar-display mt-3 text-4xl">Pruebas y resultados</h1>
    <div className="mt-5 flex flex-wrap gap-4 text-cyan-200"><Link href={root+"/athletes"}>Administrar atletas</Link><Link href={root+"/judges"}>Administrar jueces</Link></div>
    <div className="mt-6 grid gap-4">{events.map(event=><article key={event.id} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
      <p className="sivar-kicker">WOD {event.eventCode}</p><h2 className="mt-2 text-2xl font-bold">{event.name}</h2>
      <p className="mt-2 text-slate-300">{event.scoreType==="MAX_WEIGHT"?"Peso válido en kg":"Repeticiones totales"}{event.timeCapSeconds ? " · "+Math.floor(event.timeCapSeconds/60)+" min" : ""}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link className="rounded bg-cyan-300 px-4 py-3 font-bold text-slate-950" href={root+`/events/${event.id}/scores`}>Resultados por heat</Link>
        <Link className="rounded border border-cyan-300 px-4 py-3 text-cyan-200" href={root+`/events/${event.id}/heats`}>Administrar heats</Link>
      </div>
      <details className="mt-4 text-sm"><summary className="cursor-pointer text-slate-300">Configuración</summary>
        <Link className="inline-block py-3" href={root+`/events/${event.id}/edit`}>Editar WOD</Link>
        {event.publicVisible && <form action={async()=>{"use server";await hideEventAction(id,event.id);}}><button>Ocultar WOD</button></form>}
      </details>
    </article>)}</div><Link href={root+"/events/new"} className="mt-5 inline-block text-sm text-cyan-300">Añadir WOD</Link>
  </div>;
}
