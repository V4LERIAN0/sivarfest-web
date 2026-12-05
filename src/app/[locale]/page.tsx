import { SponsorGrid } from "@/components/public/SponsorGrid";
import { VenueLink } from "@/components/public/VenueLink";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock3, MapPin } from "lucide-react";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFooter } from "@/components/public/PublicPageFooter";
import { getPublicCompetition } from "@/features/competitions/competitions.api";
import { basePath } from "@/lib/liftmas";

import styles from "./landing.module.css";

export const dynamic = "force-dynamic";

const activityTitle = "text-xl font-black tracking-tight sm:text-2xl";

export default async function Home() {
  const [competition, locale] = await Promise.all([
    getPublicCompetition(),
    getLocale(),
  ]);
  const es = locale === "es";
  const eventDate = competition.eventDate ?? "2026-12-05";
  const year = eventDate.slice(0, 4);
  const date = new Intl.DateTimeFormat(es ? "es-SV" : "en", {
    weekday: "long", day: "numeric", month: "long",
    timeZone: "UTC",
  }).format(new Date(eventDate + "T12:00:00Z"));
  return (
    <main className="sivar-public min-h-screen">
      <PublicNavbar />
      <section className={styles.hero} aria-labelledby="meet-name">
        <div className={styles.art} aria-hidden="true">
          <Image src={basePath + "/liftmas/barbell-hero.webp"} alt="" fill sizes="100vw" preload />
        </div>
        <div className={`${styles.content} mx-auto max-w-7xl px-5 md:px-10`}>
          <h1 id="meet-name" className={`${styles.title} sivar-display text-white`}>
            Liftmas <span className={styles.year}>{year}</span>
          </h1>
          <p className="mt-3 text-lg font-bold tracking-tight text-white sm:text-2xl">
            {es ? "Competencia de Cross Training" : "Cross Training Competition"}
          </p>
          <div className="mt-6 flex max-w-fit flex-wrap gap-x-5 gap-y-2 border-t border-white/25 pt-4 text-sm font-bold text-slate-100 md:text-base">
            <time dateTime={eventDate} className="inline-flex items-center gap-2">
              <CalendarDays size={16} aria-hidden="true" className="text-cyan-300" />
              <span className="first-letter:uppercase">{date}</span>
            </time>
            {competition.startTime && (
              <time dateTime={competition.startTime} className="inline-flex items-center gap-2">
                <Clock3 size={16} aria-hidden="true" className="text-cyan-300" />
                {competition.startTime.slice(0, 5)}
              </time>
            )}
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} aria-hidden="true" className="text-cyan-300" />
              <VenueLink name={competition.locationName} />
            </span>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 sm:gap-4">
            <Link href="/heats" className="sivar-primary-button inline-flex min-h-11 items-center gap-2 px-4 py-2.5 text-sm font-black sm:px-5 sm:text-base">
              {es ? "Consultar heats" : "Heat schedule"}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/leaderboard" className="inline-flex min-h-11 items-center border border-white/45 bg-black/40 px-4 py-2.5 text-sm font-bold text-white hover:border-white sm:px-5 sm:text-base">
              {es ? "Ver resultados" : "View results"}
            </Link>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-12 px-5 py-12 md:px-10">
        <section>
          <h2 className="sivar-display text-3xl">
            {es ? "WODs del evento" : "Event WODs"}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {["Clean / Clean & Jerk", es ? "AMRAP de 26 reps por ronda" : "26-rep AMRAP"].map((name, i) => (
              <Link
                key={name}
                href="/events"
                className="flex items-center justify-between border border-slate-700 bg-slate-900/50 p-5 hover:border-cyan-300"
              >
                <div>
                  <h3 className={activityTitle}>{name}</h3>
                  <p className="mt-1 text-sm text-slate-300">WOD {i + 1} (8 min)</p>
                </div>
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="sivar-display text-3xl">
            {es ? "Programa" : "Program"}
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3 md:gap-4">
            {[
              ["06:00", es ? "Carrera 3 km / 5 km" : "3 km / 5 km run"],
              ["08:00", "Cross Training"],
              ["14:30", es ? "Premiación" : "Awards"],
            ].map(([time, label]) => (
              <li className="flex items-center gap-4 border border-slate-700 bg-slate-900/50 px-5 py-4 sm:flex-col sm:items-start sm:gap-2 sm:p-5" key={time}>
                <time dateTime={time} className="text-base font-bold tabular-nums text-cyan-300">{time}</time>
                <span className={activityTitle}>{label}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-slate-400">
            {es ? "Hora de El Salvador" : "El Salvador local time"}
          </p>
        </section>
        <section>
          <h2 className="sivar-display text-3xl">
            {es ? "Aliados de Liftmas" : "Liftmas partners"}
          </h2>
          <SponsorGrid />
        </section>
      </div>
      <PublicPageFooter />
    </main>
  );
}
