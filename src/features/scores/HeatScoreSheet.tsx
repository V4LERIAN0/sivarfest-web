"use client";

import { displayHeatName } from "@/features/heats/heat-display";

import { displayCompetitionScore } from "@/features/leaderboards/score-display";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { apiClient } from "@/lib/api-client";
import type { EventResponse } from "@/features/events/events.types";
import type { HeatResponse } from "@/features/heats/heats.types";
import type {
  EventLeaderboardResponse,
  OverallLeaderboardResponse,
} from "@/features/leaderboards/leaderboards.types";
import { standingsChannel } from "@/features/leaderboards/LiveStandings";
import { formatScoreTime } from "./score-request";
import { ScoreLifecycleActions } from "./ScoreLifecycleActions";
import { ScoreAuditHistory } from "./ScoreAuditHistory";
import type { ScoreEntryRequest, ScoreResponse } from "./scores.types";

interface Props {
  event: EventResponse;
  heats: HeatResponse[];
  scores: ScoreResponse[];
  board: EventLeaderboardResponse;
  overall: OverallLeaderboardResponse;
}
type Draft = { value: string; time: string; revision: number | null };
const field =
  "mt-1 block min-h-11 w-full rounded border border-slate-600 bg-slate-950 px-3 text-white";
const button =
  "min-h-11 rounded bg-cyan-300 px-4 py-2 font-bold text-slate-950 disabled:opacity-40";
const statuses = {
  DRAFT: "Borrador",
  SUBMITTED: "Enviado por juez",
  VALIDATED: "Validado",
  REJECTED: "Rechazado",
  PUBLISHED: "Publicado",
  LOCKED: "Bloqueado",
};

function recorded(score?: ScoreResponse): Draft {
  return {
    value: String(score?.weightValue ?? score?.reps ?? ""),
    time: formatScoreTime(score?.tiebreakValue),
    revision: score?.revision ?? null,
  };
}
function entry(
  draft: Draft,
  weight: boolean,
  score?: ScoreResponse,
): ScoreEntryRequest {
  const raw = draft.value.trim().replace(",", ".");
  if (!(weight ? /^\d+(\.\d{1,3})?$/ : /^\d+$/).test(raw))
    throw Error(
      weight
        ? "Escribe un peso en kg con hasta tres decimales."
        : "Escribe las repeticiones como número entero.",
    );
  const n = Number(raw);
  if ((weight && n >= 1e9) || (!weight && n > 2147483647))
    throw Error("El valor excede el máximo admitido.");
  const data: ScoreEntryRequest = weight ? { weightValue: n } : { reps: n };
  if (score?.notes) data.notes = score.notes;
  if (!weight && draft.time.trim()) {
    const match = /^(\d+):([0-5]\d)$/.exec(draft.time.trim());
    if (!match) throw Error("Usa m:ss en segundos enteros, por ejemplo 3:07.");
    const seconds = Number(match[1]) * 60 + Number(match[2]);
    if (n < 52 || seconds <= 0 || seconds > 480)
      throw Error(
        "El tiempo aplica desde 52 reps y debe estar entre 0:01 y 8:00.",
      );
    data.tiebreakValue = seconds;
  }
  return data;
}

export function HeatScoreSheet({
  event,
  heats,
  scores,
  board,
  overall,
}: Props) {
  const router = useRouter();
  const [refreshing, refresh] = useTransition();
  const [category, setCategory] = useState(
    String(board.categories[0]?.categoryId ?? ""),
  );
  const options = heats.filter((h) =>
    h.assignments.some((a) => String(a.categoryId) === category),
  );
  const [heatId, setHeat] = useState("");
  const heat = options.find((h) => String(h.id) === heatId) ?? options[0];
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const dirty = Object.keys(drafts).length > 0;
  const locked = busy || refreshing;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const change = (action: () => void) => {
    if (
      dirty &&
      !window.confirm("¿Descartar los cambios sin guardar en este heat?")
    )
      return;
    setDrafts({});
    setErrors({});
    setNotice("");
    setConfirming(false);
    action();
  };
  const weight = event.scoreType === "MAX_WEIGHT";
  const members = heat?.assignments ?? [];
  const saved = new Map(scores.map((s) => [s.athleteId, s]));
  const prepared = members.filter((a) => {
    const s = saved.get(a.athleteId);
    return s && !["PUBLISHED", "LOCKED"].includes(s.status);
  });
  const blank = members.filter((a) => !saved.has(a.athleteId)).length;
  const group = board.categories.find((c) => String(c.categoryId) === category);
  const general = overall.categories.find(
    (c) => String(c.categoryId) === category,
  );
  const url = `/admin/competitions/${event.competitionId}/events/${event.id}/categories/${category}/heats/${heat?.id}/scores`;

  function edit(id: number, key: "value" | "time", value: string) {
    const original = recorded(saved.get(id));
    setDrafts((prev) => {
      const next = { ...prev },
        row = { ...(prev[id] ?? original), [key]: value };
      if (row.value === original.value && row.time === original.time)
        delete next[id];
      else next[id] = row;
      return next;
    });
    setErrors((prev) => ({ ...prev, [id]: "" }));
    setNotice("");
    setConfirming(false);
  }
  function failure(e: unknown) {
    const message = isAxiosError(e) ? e.response?.data?.message : null;
    setNotice(
      message || "No se confirmó la operación. Actualiza antes de reintentar.",
    );
  }
  async function save(ids: number[]) {
    const issues: Record<number, string> = {};
    const rows = ids.flatMap((athleteId) => {
      try {
        return [
          {
            athleteId,
            revision: drafts[athleteId].revision,
            score: entry(drafts[athleteId], weight, saved.get(athleteId)),
          },
        ];
      } catch (e) {
        issues[athleteId] = (e as Error).message;
        return [];
      }
    });
    setErrors(issues);
    if (Object.keys(issues).length) {
      setNotice("Revisa las filas marcadas. Se conservaron todos los cambios.");
      return;
    }
    setBusy(true);
    try {
      await apiClient.put(url, { rows });
      setDrafts((prev) => {
        const next = { ...prev };
        ids.forEach((id) => delete next[id]);
        return next;
      });
      setNotice(`${rows.length} resultado(s) guardado(s) en privado.`);
      refresh(() => router.refresh());
    } catch (e) {
      failure(e);
    } finally {
      setBusy(false);
    }
  }
  async function publish() {
    if (dirty || !confirming || locked) return;
    setBusy(true);
    try {
      const { data } = await apiClient.post<{ published: number }>(
        url + "/publish",
        {
          rows: members.map((a) => ({
            athleteId: a.athleteId,
            revision: saved.get(a.athleteId)?.revision ?? null,
          })),
        },
      );
      if (typeof BroadcastChannel === "function") {
        const channel = new BroadcastChannel(standingsChannel);
        channel.postMessage(event.id);
        channel.close();
      }
      setNotice(`${data.published} resultado(s) publicado(s).`);
      refresh(() => router.refresh());
    } catch (e) {
      failure(e);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }
  return (
    <div>
      <div className="my-6 grid gap-4 sm:grid-cols-2">
        <label>
          División
          <select
            aria-label="División"
            className={field}
            value={category}
            disabled={locked}
            onChange={(e) =>
              change(() => {
                setCategory(e.target.value);
                setHeat("");
              })
            }
          >
            {board.categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>
        </label>
        <label>
          Heat
          <select
            aria-label="Heat"
            className={field}
            value={heat?.id ?? ""}
            disabled={locked}
            onChange={(e) => change(() => setHeat(e.target.value))}
          >
            {!options.length && <option value="">Sin asignaciones</option>}
            {options.map((h) => (
              <option key={h.id} value={h.id}>
                {displayHeatName(h.name)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {heat && (
        <>
          <h2 className="text-xl font-bold">{displayHeatName(heat.name)}</h2>
          <p className="mt-1 text-sm text-slate-300">
            {members.length} atletas, {blank} sin resultado, {prepared.length}{" "}
            pendientes de publicación
          </p>
          <div className="my-4 grid gap-3">
            {members.map((a) => {
              const id = a.athleteId,
                s = saved.get(id),
                draft = drafts[id] ?? recorded(s);
              const readOnly =
                locked || s?.status === "PUBLISHED" || s?.status === "LOCKED";
              return (
                <article
                  key={id}
                  data-athlete={id}
                  className="rounded-xl border border-slate-700 bg-slate-900 p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-black">
                      {a.positionNumber} — {a.athleteName}
                    </h3>
                    <span className="text-sm text-cyan-200">
                      {drafts[id]
                        ? "Sin guardar"
                        : s
                          ? statuses[s.status]
                          : "Sin resultado"}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label>
                      {weight ? "Peso válido (kg)" : "Repeticiones totales"}
                      <input
                        className={field}
                        disabled={readOnly}
                        inputMode={weight ? "decimal" : "numeric"}
                        value={draft.value}
                        aria-invalid={!!errors[id]}
                        onChange={(e) => edit(id, "value", e.target.value)}
                      />
                    </label>
                    {!weight && (
                      <label>
                        Tiempo al completar la segunda ronda (m:ss)
                        <input
                          className={field}
                          placeholder="3:07"
                          disabled={readOnly}
                          value={draft.time}
                          onChange={(e) => edit(id, "time", e.target.value)}
                        />
                      </label>
                    )}
                  </div>
                  {!weight && (
                    <p className="mt-2 text-sm text-slate-300">
                      Antes de 52 reps, deja el tiempo vacío.
                      {Number(draft.value) >= 52 &&
                        !draft.time &&
                        " Falta el tiempo para publicar."}
                    </p>
                  )}
                  {errors[id] && (
                    <p role="alert" className="mt-2 text-red-300">
                      {errors[id]}
                    </p>
                  )}
                  {s?.rejectionReason && (
                    <p className="text-red-300">{s.rejectionReason}</p>
                  )}
                  {drafts[id] && (
                    <button
                      disabled={locked}
                      className="mt-2 py-2 text-sm text-cyan-300"
                      onClick={() => save([id])}
                    >
                      Guardar esta fila
                    </button>
                  )}
                  {s && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm text-slate-300">
                        Historial y correcciones
                      </summary>
                      <ScoreAuditHistory key={s.revision} score={s} />
                      {!dirty && !locked && (
                        <ScoreLifecycleActions
                          competitionId={event.competitionId}
                          score={s}
                          heatMode
                        />
                      )}
                    </details>
                  )}
                </article>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className={button}
              disabled={locked || !dirty}
              onClick={() => save(Object.keys(drafts).map(Number))}
            >
              Guardar todo en privado
            </button>
            <button
              disabled={locked || dirty || !prepared.length}
              className="min-h-11 rounded border border-cyan-300 px-4 font-bold text-cyan-200 disabled:opacity-40"
              onClick={() => setConfirming(true)}
            >
              Publicar este heat
            </button>
          </div>
          {dirty && (
            <p className="mt-2 text-sm text-amber-200">
              Guarda los cambios antes de publicar.
            </p>
          )}
          {confirming && (
            <section
              role="alertdialog"
              aria-label="Confirmar publicación"
              className="my-4 rounded border border-cyan-300 p-4"
            >
              <h3 className="font-black">
                {event.competitionName} — WOD {event.eventCode} —{" "}
                {group?.categoryName} — {displayHeatName(heat.name)}
              </h3>
              <p className="my-3">
                Se validarán y publicarán {prepared.length} resultados:{" "}
                {prepared.map((a) => a.athleteName).join(", ")}. Sin resultado:{" "}
                {blank}.
              </p>
              <button className={button} disabled={locked} onClick={publish}>
                Confirmar publicación
              </button>{" "}
              <button
                className="min-h-11 px-3"
                disabled={locked}
                onClick={() => setConfirming(false)}
              >
                Cancelar
              </button>
            </section>
          )}
        </>
      )}
      {notice && (
        <p role="status" className="my-3 rounded border border-slate-600 p-3">
          {notice}
        </p>
      )}
      <details className="my-8 border-t border-slate-600 py-4">
        <summary className="cursor-pointer font-bold">
          Clasificación privada del WOD y la general — {group?.categoryName}
        </summary>
        <p className="my-2 text-sm text-slate-300">
          Toda la división. Incluye resultados guardados y envíos de jueces. Más
          WODs puntuados tienen prioridad.
        </p>
        <ul>
          {group?.rows.map((r) => (
            <li key={r.athleteId} className="border-b border-slate-800 py-2">
              WOD {r.rank ? "#" + r.rank : "—"} — {r.athleteName} —{" "}
              {displayCompetitionScore(r) ?? "Sin resultado"} {r.tiebreakDisplay}
            </li>
          ))}
        </ul>
        <h3 className="mt-5 font-bold">General</h3>
        <ul>
          {general?.rows.map((r) => (
            <li key={r.athleteId} className="border-b border-slate-800 py-2">
              #{r.rank ?? "—"} — {r.athleteName} — {r.totalPoints ?? "—"} pts —{" "}
              {r.scoredEvents}/{r.totalEvents} WODs{" "}
              {r.tied &&
                r.scoredEvents === r.totalEvents &&
                "— Empate para resolución de organización"}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
