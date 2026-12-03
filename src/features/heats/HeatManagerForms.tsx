"use client";

import { referenceSchedule } from "@/content/heat-schedule";
import { AthleteAdminResponse } from "@/features/athletes/athletes.types";
import { CategoryResponse } from "@/features/categories/categories.types";
import { EventResponse } from "@/features/events/events.types";
import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  assignAthleteAction,
  createHeatAction,
  generateHeatsAction,
  updateAssignmentAction,
} from "./heat.actions";
import { HeatAssignmentResponse } from "./heats.types";

const field =
  "mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none ring-cyan-500 focus:ring-2";

export function CreateHeatForm({
  competitionId,
  eventId,
  nextHeatNumber,
}: {
  competitionId: number;
  eventId: number;
  nextHeatNumber: number;
}) {
  const [state, action] = useActionState(
    createHeatAction.bind(null, competitionId, eventId),
    { error: null }
  );
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <Field label="Nombre">
        <input
          name="name"
          defaultValue={`Heat ${nextHeatNumber}`}
          required
          className={field}
        />
      </Field>
      <Field label="Número de heat">
        <input
          name="heatNumber"
          type="number"
          min={1}
          defaultValue={nextHeatNumber}
          required
          className={field}
        />
      </Field>
      <Field label="Hora programada">
        <input name="scheduledTime" type="datetime-local" className={field} />
      </Field>
      <Field label="Cupos">
        <input
          name="capacity"
          type="number"
          min={1}
          defaultValue={4}
          required
          className={field}
        />
      </Field>
      <Field label="Estado">
        <select name="status" defaultValue="SCHEDULED" className={field}>
          <option>SCHEDULED</option>
          <option>CHECK_IN_OPEN</option>
          <option>ON_FLOOR</option>
          <option>IN_PROGRESS</option>
          <option>COMPLETED</option>
          <option>DELAYED</option>
        </select>
      </Field>
      <Field label="Orden">
        <input
          name="displayOrder"
          type="number"
          min={0}
          defaultValue={nextHeatNumber}
          required
          className={field}
        />
      </Field>
      <Field label="Notas">
        <input name="notes" className={field} />
      </Field>
      <label className="mt-7 flex items-center gap-3 text-sm font-bold">
        <input
          name="publicVisible"
          type="checkbox"
          defaultChecked
          className="size-4 accent-cyan-500"
        />
        Visible al público
      </label>
      <Feedback state={state} />
      <div className="md:col-span-2">
        <Submit label="Crear heat" />
      </div>
    </form>
  );
}

export function GenerateHeatsForm({
  missingByCategory,
  competitionId,
  eventId,
  categories,
  events,
  currentEventDisplayOrder,
  athletes,
  nextHeatNumber,
}: {
  missingByCategory: Record<number,string[]>;
  competitionId: number;
  eventId: number;
  categories: CategoryResponse[];
  events: EventResponse[];
  currentEventDisplayOrder: number;
  athletes: AthleteAdminResponse[];
  nextHeatNumber: number;
}) {
  const activeCategories = useMemo(
    () =>
      categories
        .filter((category) => category.active)
        .toSorted(
          (left, right) =>
            left.displayOrder - right.displayOrder ||
            left.name.localeCompare(right.name)
        ),
    [categories]
  );
  const previousEvents = useMemo(
    () =>
      events
        .filter(
          (candidate) =>
            candidate.id !== eventId &&
            candidate.displayOrder < currentEventDisplayOrder
        )
        .toSorted((left, right) => right.displayOrder - left.displayOrder),
    [currentEventDisplayOrder, eventId, events]
  );
  const wod = events.find(e => e.id === eventId)?.eventCode ?? "1";
  const second = wod === "2";
  const seedingMode = second ? "EVENT_STANDINGS" : "RANDOM";
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<number>>(
    () => new Set(activeCategories.map((category) => category.id))
  );
  const [state, action] = useActionState(
    generateHeatsAction.bind(null, competitionId, eventId),
    { error: null }
  );

  const toggleCategory = (categoryId: number, selected: boolean) => {
    setSelectedCategoryIds((current) => {
      const next = new Set(current);
      if (selected) next.add(categoryId);
      else next.delete(categoryId);
      return next;
    });
  };

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <p className="text-sm leading-6 text-slate-400 md:col-span-2">
        {second ? "Los resultados privados del WOD 1 determinan los nuevos heats. Los mejores puestos salen al final de cada división." : "Para reproducir las hojas del WOD 1, crea los heats y asigna los atletas manualmente. La generación automática del WOD 1 sortea los grupos."}
      </p>
      <input type="hidden" name="seedingMode" value={seedingMode}/>
      <input type="hidden" name="capacity" value="4"/>
      <Field label="Número inicial de heat">
        <input
          name="startingHeatNumber"
          type="number"
          min={1}
          defaultValue={nextHeatNumber}
          className={field}
        />
      </Field>
      <Field label="Intervalo entre heats (minutos)">
        <input
          name="minutesBetweenHeats"
          type="number"
          min={1}
          defaultValue={15}
          className={field}
        />
      </Field>
      {seedingMode === "RANDOM" ? (
        <Field label="Semilla aleatoria (opcional)">
          <input name="randomSeed" type="number" className={field} />
        </Field>
      ) : seedingMode === "EVENT_STANDINGS" ? (
        <Field label="WOD de origen">
          <select
            name="sourceEventId"
            defaultValue={previousEvents.find(e=>e.eventCode === "1")?.id ?? ""}
            required
            className={field}
          >
            <option value="" disabled>
              Choose the completed event
            </option>
            {previousEvents.filter(e=>e.eventCode === "1").map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.eventCode} · {candidate.name}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <p className="mt-7 text-sm leading-6 text-slate-400">
          Highest-ranked atletas elegibles will be placed in the last heat of
          each category.
        </p>
      )}

      <fieldset className="space-y-3 rounded-xl border border-slate-800 p-4 md:col-span-2">
        <legend className="px-2 text-sm font-black text-slate-200">
          Divisiones y horarios de inicio
        </legend>
        <div className="grid gap-3">
          {activeCategories.map((category) => {
            const athleteCount = athletes.filter(
              (athlete) => athlete.categoryId === category.id
            ).length;
            const selected = selectedCategoryIds.has(category.id);
            const schedule = referenceSchedule(category, wod);
            return (
              <div
                key={category.id}
                className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3 sm:grid-cols-[1fr_1fr_5rem] sm:items-end"
              >
                <label className="flex items-start gap-3 text-sm font-bold text-slate-200">
                  <input
                    name="categoryId"
                    type="checkbox"
                    value={category.id}
                    checked={selected}
                    onChange={(event) =>
                      toggleCategory(category.id, event.target.checked)
                    }
                    className="mt-1 size-4 accent-cyan-500"
                  />
                  <span>
                    {category.name}
                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      {athleteCount} atletas elegibles
                    </span>
                  </span>
                </label>
                <label className="text-xs font-bold text-slate-400">
                  Inicio del primer heat
                  <input
                    name={`category-${category.id}-firstHeatTime`}
                    type="datetime-local"
                    disabled={!selected}
                    defaultValue={schedule.start}
                    className={field}
                  />
                </label>
                <label className="text-xs font-bold text-slate-300">Cupos<input className={field} type="number" min={1}
                  name={`capacity-${category.id}`} disabled={!selected} defaultValue={schedule.capacity} required/></label>
                {second && selected && missingByCategory[category.id]?.length > 0 && <p className="text-sm text-amber-200 sm:col-span-3">
                  Sin resultado en WOD 1: {missingByCategory[category.id].join(", ")}.
                </p>}
              </div>
            );
          })}
        </div>
      </fieldset>
      <label className="flex items-center gap-3 text-sm font-bold">
        <input
          name="publicVisible"
          type="checkbox"
          defaultChecked
          className="size-4 accent-cyan-500"
        />
        Mostrar los heats generados al público
      </label>
      {second && <p className="text-sm text-amber-200 md:col-span-2">Horario de referencia: el heat 4 de Scaled hombres y el almuerzo figuran a las 12:30 p. m. La organización debe confirmar el horario.</p>}
      <Feedback state={state} />
      <div className="md:col-span-2">
        <Submit label="Generar heats por división" />
      </div>
    </form>
  );
}

export function AssignAthleteForm({
  competitionId,
  eventId,
  heatId,
  athletes,
  nextPosition,
}: {
  competitionId: number;
  eventId: number;
  heatId: number;
  athletes: AthleteAdminResponse[];
  nextPosition: number;
}) {
  const [state, action] = useActionState(
    assignAthleteAction.bind(null, competitionId, eventId, heatId),
    { error: null }
  );
  return (
    <form action={action} className="grid gap-3 md:grid-cols-3">
      <select name="athleteId" required className={field}>
        <option value="">Seleccionar atleta</option>
        {athletes.map((athlete) => (
          <option key={athlete.id} value={athlete.id}>
            {athlete.bibNumber ? `#${athlete.bibNumber} · ` : ""}
            {athlete.fullName} · {athlete.categoryName}
          </option>
        ))}
      </select>
      <input
        aria-label="Carril o estación"
        name="positionNumber"
        type="number"
        min={1}
        defaultValue={nextPosition}
        required
        className={field}
      />
      <div className="mt-2">
        <Submit label="Asignar" />
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-300 md:col-span-2">
        <input name="allowCapacityOverride" type="checkbox" />
        Permitir exceder los cupos
      </label>
      <Feedback state={state} />
    </form>
  );
}

export function AssignmentPositionForm({
  competitionId,
  eventId,
  assignment,
}: {
  competitionId: number;
  eventId: number;
  assignment: HeatAssignmentResponse;
}) {
  const [state, action] = useActionState(
    updateAssignmentAction.bind(
      null,
      competitionId,
      eventId,
      assignment.id,
      assignment.athleteId
    ),
    { error: null }
  );
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <label className="text-xs text-slate-400">
        Carril o estación
        <input
          name="positionNumber"
          type="number"
          min={1}
          defaultValue={assignment.positionNumber}
          required
          className="ml-2 w-16 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white"
        />
      </label>
      <Submit label="Guardar carril" />
      {state.success && (
        <span className="text-xs text-emerald-300">{state.success}</span>
      )}
      {state.error && <span className="text-xs text-red-300">{state.error}</span>}
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="text-sm font-bold text-slate-200">
      {label}
      {children}
    </label>
  );
}

function Feedback({
  state,
}: {
  state: { error: string | null; success?: string | null };
}) {
  if (!state.error && !state.success) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`text-sm font-bold md:col-span-2 ${
        state.error ? "text-red-300" : "text-emerald-300"
      }`}
    >
      {state.error ?? state.success}
    </p>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-black text-black hover:bg-cyan-400 disabled:opacity-50"
    >
      {pending ? "Working..." : label}
    </button>
  );
}
