"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/features/auth/LogoutButton";

export function AdminSidebar({ competitionId }: { competitionId: number }) {
  const pathname = usePathname();
  const root = `/admin/competitions/${competitionId}`;
  const sections = [
    ["Configuración", "settings"], ["Divisiones", "categories"], ["Atletas", "athletes"],
    ["WODs", "events"], ["Avisos", "announcements"], ["Jueces", "judges"],
  ];
  function navLink(label: string, href: string, includeChildren = false) {
    const active = pathname === href || (includeChildren && pathname.startsWith(href + "/"));
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`rounded-lg px-3 py-2 ${active ? "bg-slate-800 text-white" : "hover:bg-slate-900 hover:text-white"}`}>
        {label}
      </Link>
    );
  }

  return (
    <aside className="flex w-full flex-col border-r border-slate-800 bg-slate-950 p-5 text-white lg:min-h-screen lg:w-56 lg:shrink-0">
      <Link href="/admin" className="text-lg font-black">Liftmas Admin</Link>
      <nav aria-label="Administración" className="mt-3 flex flex-wrap gap-2 text-sm text-slate-300 lg:mt-8 lg:flex-1 lg:flex-col">
        {navLink("Panel", "/admin")}
        {navLink("Competencias", "/admin/competitions")}
        <div className="my-2 hidden border-t border-slate-800 lg:block" />
        {sections.map(([label, path]) => navLink(label, root + "/" + path, true))}
        {navLink("Portal público", "/")}
        <div className="pt-4 lg:mt-auto lg:border-t lg:border-slate-800"><LogoutButton /></div>
      </nav>
    </aside>
  );
}
