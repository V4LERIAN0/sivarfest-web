import Link from "next/link";
import { getPublicCompetition } from "@/features/competitions/competitions.api";
import { getAdminAthletes } from "@/features/athletes/athletes.api";
import { getAdminCategories } from "@/features/categories/categories.api";
import { getAdminEvents } from "@/features/events/events.api";

export default async function AdminDashboardPage() {
  const { id, name } = await getPublicCompetition();
  const [athletes, categories, events] = await Promise.all([
    getAdminAthletes(id), getAdminCategories(id), getAdminEvents(id),
  ]);
  const sections = [
    { label: "Atletas", count: athletes.length, path: "athletes" },
    { label: "Divisiones", count: categories.length, path: "categories" },
    { label: "WODs", count: events.length, path: "events" },
  ];

  return (
    <div>
      <h1 className="text-4xl font-black">Panel de administración</h1>
      <p className="mt-2 text-slate-400">{name}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {sections.map(({ label, count, path }) => (
          <Link key={path} href={`/admin/competitions/${id}/${path}`}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 hover:border-cyan-500">
            <span className="block text-sm text-slate-300">{label}</span>
            <span className="mt-2 block text-3xl font-black">{count}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
