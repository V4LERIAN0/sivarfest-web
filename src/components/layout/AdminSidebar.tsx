"use client";

import Link from "next/link";
import { LogoutButton } from "@/features/auth/LogoutButton";
import { usePathname } from "next/navigation";

export function AdminSidebar() {
  const pathname = usePathname();
  const competitionId = pathname.match(/\/admin\/competitions\/(\d+)/)?.[1];
  const item = "rounded-lg px-3 py-2 hover:bg-slate-900 hover:text-white";

  return (
    <aside className="flex w-full lg:min-h-screen lg:w-56 lg:shrink-0 flex-col border-r border-slate-800 bg-slate-950 p-5 text-white">
      <Link href="/admin" className="text-lg font-black">
        Liftmas Admin
      </Link>
      <nav className="mt-3 flex flex-wrap lg:mt-8 lg:flex-1 lg:flex-col gap-2 text-sm text-slate-300">
        <Link href="/admin" className={item}>
          Panel
        </Link>
        <Link href="/admin/competitions" className={item}>
          Competencias
        </Link>
        {competitionId && (
          <>
            <div className="my-2 border-t border-slate-800" />
            <p className="px-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Competencia actual
            </p>
            <Link
              href={`/admin/competitions/${competitionId}/settings`}
              className={item}
            >
              Configuración
            </Link>
            <Link
              href={`/admin/competitions/${competitionId}/categories`}
              className={item}
            >
              Divisiones
            </Link>
            <Link
              href={`/admin/competitions/${competitionId}/athletes`}
              className={item}
            >
              Atletas
            </Link>
            <Link
              href={`/admin/competitions/${competitionId}/events`}
              className={item}
            >
              WODs
            </Link>
            <Link
              href={`/admin/competitions/${competitionId}/announcements`}
              className={item}
            >
              Avisos
            </Link>
            <Link
              href={`/admin/competitions/${competitionId}/judges`}
              className={item}
            >
              Jueces
            </Link>
          </>
        )}
        <Link href="/" className={item}>
          Portal público
        </Link>
        <div className="lg:mt-auto lg:border-t border-slate-800 pt-4">
          <LogoutButton />
        </div>
      </nav>
    </aside>
  );
}
