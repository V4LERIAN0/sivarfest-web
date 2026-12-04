import { displayHeatName } from "@/features/heats/heat-display";
import { getTranslations } from "next-intl/server";
import { competitionDateTime, competitionTimeZone } from "@/lib/competition-time";
import { getAdminEventLeaderboardPreview } from "@/features/leaderboards/leaderboards.api";
import { ExperienceAction } from "@/features/athletes/ExperienceAction";
import { getAdminAthletes } from "@/features/athletes/athletes.api";
import { getAdminCategories } from "@/features/categories/categories.api";
import { getAdminCompetitionById } from "@/features/competitions/competitions.api";
import { getAdminEvent, getAdminEvents } from "@/features/events/events.api";
import {
  cancelHeatAction,
  removeAssignmentAction,
} from "@/features/heats/heat.actions";
import {
  AssignAthleteForm,
  AssignmentPositionForm,
  CreateHeatForm,
  GenerateHeatsForm,
} from "@/features/heats/HeatManagerForms";
import { getAdminHeats } from "@/features/heats/heats.api";
import { removeJudgeAssignmentAction } from "@/features/judges/judge.actions";
import { JudgeAssignmentForm } from "@/features/judges/JudgeForms";
import {
  getAdminHeatJudgeAssignments,
  getAdminJudges,
} from "@/features/judges/judges.api";
import Link from "next/link";

export default async function AdminHeatsPage({
  params,
}: {
  params: Promise<{ competitionId: string; eventId: string }>;
}) {
  const route = await params;
  const competitionId = Number(route.competitionId);
  const eventId = Number(route.eventId);
  const heatStatus = await getTranslations("Heats.status");
  const [competition, event, events, heats, athletes, categories] =
    await Promise.all([
      getAdminCompetitionById(competitionId),
      getAdminEvent(eventId),
      getAdminEvents(competitionId),
      getAdminHeats(eventId),
      getAdminAthletes(competitionId),
      getAdminCategories(competitionId),
    ]);
  const source = events.find(e => e.eventCode === "1");
  const previousBoard = event.eventCode === "2" && source ? await getAdminEventLeaderboardPreview(competitionId, source.id) : null;
  const missingByCategory = Object.fromEntries((previousBoard?.categories ?? []).map(c => [
    c.categoryId, c.rows.filter(r=>r.rank === null).map(r=>r.athleteName)
  ]));
  const activeHeats = heats.filter((heat) => heat.status !== "CANCELLED");
  const [judges, assignmentLists] = await Promise.all([
    getAdminJudges(competitionId),
    Promise.all(
      activeHeats.map((heat) => getAdminHeatJudgeAssignments(heat.id)),
    ),
  ]);
  const judgeAssignments = new Map(
    assignmentLists
      .flat()
      .map((assignment) => [assignment.heatAssignmentId, assignment]),
  );
  const historicalHeats = heats.filter((heat) => heat.status === "CANCELLED");
  const maxNumber = Math.max(0, ...heats.map((heat) => heat.heatNumber));
  const eligibleAthletes = athletes.filter(
    (athlete) =>
      athlete.status !== "WITHDRAWN" && athlete.status !== "DISQUALIFIED",
  );

  return (
    <div>
      <Link
        href={`/admin/competitions/${competitionId}/events`}
        className="text-sm font-bold text-slate-400 hover:text-white"
      >
        ← Volver a los WODs
      </Link>
      <div className="mt-8">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-cyan-400">
          {competition.name} — Event {event.eventCode}
        </p>
        <h1 className="mt-3 text-4xl font-black">Administrar heats</h1>
        <p className="mt-2 text-slate-400">
          {event.name} — Horarios, atletas y carriles.
        </p>
      </div>

      <div className="mt-8 grid gap-6">
        <Panel title="Crear un heat">
          <CreateHeatForm
            competitionId={competitionId}
            eventId={eventId}
            nextHeatNumber={maxNumber + 1}
          />
        </Panel>
        <Panel title="Generación de heats por división">
          <GenerateHeatsForm
            missingByCategory={missingByCategory}
            competitionId={competitionId}
            eventId={eventId}
            categories={categories}
            events={events}
            currentEventDisplayOrder={event.displayOrder}
            athletes={eligibleAthletes}
            nextHeatNumber={maxNumber + 1}
          />
        </Panel>
      </div>

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black">Heats activos</h2>
          <p className="mt-1 text-sm text-slate-400">
            {activeHeats.length} activos — {historicalHeats.length} cancelados
          </p>
        </div>
        <Link
          href="/heats"
          className="text-sm font-bold text-cyan-400 hover:text-cyan-300"
        >
          Ver horario público →
        </Link>
      </div>

      <div className="mt-5 space-y-6">
        {activeHeats.map((heat) => {
          const heatCategory = heat.assignments[0];
          const usedLanes = new Set(
            heat.assignments.map((assignment) => assignment.positionNumber),
          );
          let nextLane = 1;
          while (usedLanes.has(nextLane)) nextLane += 1;
          return (
            <article
              key={heat.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-black">{displayHeatName(heat.name)}</h3>
                    <Tag>{heatStatus(heat.status)}</Tag>
                    <Tag>
                      {heat.assignedCount}/{heat.capacity} athletes
                    </Tag>
                    <Tag>
                      {heatCategory?.categoryName ?? "Unassigned category"}
                    </Tag>
                    {!heat.publicVisible && <Tag>Privado</Tag>}
                  </div>
                  <p className="mt-2 text-sm text-slate-400">
                    {formatDateTime(heat.scheduledTime)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/admin/competitions/${competitionId}/events/${eventId}/heats/${heat.id}/edit`}
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold hover:bg-slate-800"
                  >
                    Editar
                  </Link>
                  <form
                    action={cancelHeatAction.bind(
                      null,
                      competitionId,
                      eventId,
                      heat.id,
                    )}
                  >
                    <button className="rounded-lg border border-red-500/40 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-500/10">
                      Cancelar
                    </button>
                  </form>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-3xl text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="pb-3">Atleta</th>
                      <th className="pb-3">División</th>
                      <th className="pb-3">Check-in</th>
                      <th className="pb-3">Carril</th>
                      <th className="pb-3">Juez</th>
                      <th className="pb-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {heat.assignments.map((assignment) => (
                      <tr
                        key={assignment.id}
                        className="border-t border-slate-800"
                      >
                        <td className="py-3 font-bold">
                          {assignment.bibNumber
                            ? `#${assignment.bibNumber} — `
                            : ""}
                          {assignment.athleteName}
                        </td>
                        <td className="py-3 text-slate-300">
                          {assignment.categoryName}
                        </td>
                        <td className="py-3 pr-3">
                          {["CHECKED_IN", "MANUAL_CHECKED_IN"].includes(
                            assignment.checkInStatus,
                          ) ? (
                            <span className="text-emerald-300">Confirmado</span>
                          ) : heat.status !== "COMPLETED" ? (
                            <ExperienceAction
                              path={`/admin/heat-assignments/${assignment.id}/check-in`}
                              label="Confirmar asistencia"
                            />
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                        <td className="py-3">
                          <AssignmentPositionForm
                            competitionId={competitionId}
                            eventId={eventId}
                            assignment={assignment}
                          />
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            <JudgeAssignmentForm
                              competitionId={competitionId}
                              eventId={eventId}
                              positionId={assignment.id}
                              judges={judges}
                              assignment={judgeAssignments.get(assignment.id)}
                            />
                            {judgeAssignments.has(assignment.id) && (
                              <form
                                action={removeJudgeAssignmentAction.bind(
                                  null,
                                  competitionId,
                                  eventId,
                                  judgeAssignments.get(assignment.id)!.id,
                                )}
                              >
                                <button className="text-xs font-bold text-red-300 hover:text-red-200">
                                  Retirar juez
                                </button>
                              </form>
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-right">
                          <form
                            action={removeAssignmentAction.bind(
                              null,
                              competitionId,
                              eventId,
                              assignment.id,
                            )}
                          >
                            <button className="text-xs font-bold text-red-300 hover:text-red-200">
                              Retirar
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                    {heat.assignments.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="border-t border-slate-800 py-5 text-center text-slate-500"
                        >
                          No athletes assigned.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="mt-5 border-t border-slate-800 pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Agregar atleta al carril o estación
                </p>
                <AssignAthleteForm
                  competitionId={competitionId}
                  eventId={eventId}
                  heatId={heat.id}
                  athletes={
                    heatCategory
                      ? eligibleAthletes.filter(
                          (athlete) =>
                            athlete.categoryId === heatCategory.categoryId,
                        )
                      : eligibleAthletes
                  }
                  nextPosition={nextLane}
                />
              </div>
            </article>
          );
        })}
        {activeHeats.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-700 py-12 text-center text-slate-400">
            No active heats. Create one manually or generate them randomly.
          </p>
        )}
      </div>

      {historicalHeats.length > 0 && (
        <details className="mt-8 rounded-2xl border border-slate-800 p-5">
          <summary className="cursor-pointer font-black">
            Cancelled heat history ({historicalHeats.length})
          </summary>
          <div className="mt-4 space-y-2 text-sm text-slate-400">
            {historicalHeats.map((heat) => (
              <p key={heat.id}>
                Heat {heat.heatNumber}: {displayHeatName(heat.name)} — {heat.assignedCount}{" "}
                stored assignments — hidden publicly
              </p>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
      <h2 className="mb-5 text-xl font-black">{title}</h2>
      {children}
    </section>
  );
}
function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-300">
      {children}
    </span>
  );
}
function formatDateTime(value: string | null) {
  if (!value) return "Hora por definir";
  return new Intl.DateTimeFormat("es-SV", {
    timeZone: competitionTimeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(competitionDateTime(value));
}
