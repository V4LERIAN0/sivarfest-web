import { competitionDateTime, competitionTimeZone } from "@/lib/competition-time";
import { referenceSchedule } from "@/content/heat-schedule";
import { competitionSlug } from "@/lib/liftmas";
import { AnnouncementList } from "@/features/announcements/AnnouncementList";
import { CalendarClock, Clock3, Dumbbell, Trophy, Users } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicPageFooter } from "@/components/public/PublicPageFooter";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { CollapsibleSection } from "@/components/public/CollapsibleSection";
import { getPublicCategories } from "@/features/categories/categories.api";
import { getPublicHeats } from "@/features/heats/heats.api";
import type { HeatStatus } from "@/features/heats/heats.types";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

const statusMessageKeys = {
  SCHEDULED: "status.SCHEDULED",
  CHECK_IN_OPEN: "status.CHECK_IN_OPEN",
  ON_FLOOR: "status.ON_FLOOR",
  IN_PROGRESS: "status.IN_PROGRESS",
  COMPLETED: "status.COMPLETED",
  DELAYED: "status.DELAYED",
  CANCELLED: "status.CANCELLED",
} as const satisfies Record<HeatStatus, string>;

function statusClassName(status: HeatStatus) {
  if (status === "COMPLETED") {
    return "border-emerald-400/35 bg-emerald-400/10 text-emerald-200";
  }

  if (status === "IN_PROGRESS" || status === "ON_FLOOR") {
    return "border-[#29d9ff]/50 bg-[#29d9ff]/12 text-[#9ceeff]";
  }

  if (status === "DELAYED" || status === "CANCELLED") {
    return "border-red-400/35 bg-red-400/10 text-red-200";
  }

  return "border-white/15 bg-white/[0.04] text-white/55";
}

export default async function PublicHeatsPage() {
  const [heats, t, format, categories] = await Promise.all([
    getPublicHeats(),
    getTranslations("Heats"),
    getFormatter(),
    getPublicCategories(),
  ]);
  const orderedHeats = [...heats].sort((first, second) => {
    if (first.scheduledTime && second.scheduledTime) {
      return (
        competitionDateTime(first.scheduledTime).getTime() -
        competitionDateTime(second.scheduledTime).getTime()
      );
    }

    if (first.scheduledTime) return -1;
    if (second.scheduledTime) return 1;
    return first.displayOrder - second.displayOrder;
  });
  const eventGroups = orderedHeats.reduce((groups, heat) => {
    const group = groups.get(heat.eventId) ?? [];
    group.push(heat);
    groups.set(heat.eventId, group);
    return groups;
  }, new Map<number, typeof heats>());

  return (
    <main className="sivar-public min-h-screen bg-[#050505] text-white">
      <PublicNavbar />
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <AnnouncementList
          path={`/public/competitions/${competitionSlug}/announcements`}
        />
      </div>

      <PublicPageHeader
        eyebrow={t("publicSchedule.eyebrow")}
        title={t("publicSchedule.title")}
        description={t("publicSchedule.description")}
        aside={
          <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
            <Link
              href="/events"
              className="inline-flex min-h-12 items-center justify-center gap-2 border border-white/18 bg-white/[0.035] px-5 py-3 text-sm font-black uppercase tracking-[0.08em] text-white/75 transition hover:border-[#29d9ff]/55 hover:text-[#9ceeff]"
            >
              <Dumbbell className="h-4 w-4" aria-hidden="true" />
              {t("publicSchedule.viewEvents")}
            </Link>
            <Link
              href="/leaderboard"
              className="sivar-primary-button inline-flex min-h-12 items-center justify-center gap-2 px-5 py-3 text-sm font-black uppercase tracking-[0.08em]"
            >
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {t("publicSchedule.liveLeaderboard")}
            </Link>
          </div>
        }
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {heats.length === 0 ? (
            <div className="border border-dashed border-white/20 bg-white/[0.025] p-10 text-center sm:p-14">
              <CalendarClock
                className="mx-auto h-8 w-8 text-[#29d9ff]"
                aria-hidden="true"
              />
              <h2 className="sivar-display mt-5 text-3xl">
                {t("publicSchedule.emptyTitle")}
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/50">
                {t("publicSchedule.emptyDescription")}
              </p>
              <div className="mx-auto mt-8 max-w-3xl text-left">
                <h3 className="font-bold text-cyan-200">{t("publicSchedule.reference")}</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {categories.map(category => <article key={category.id} className="rounded border border-slate-700 p-3">
                    <h4 className="font-bold">{category.name}</h4>
                    <p className="mt-1 text-sm">WOD 1 · {referenceSchedule(category,"1").times.join(" · ")}</p>
                    <p className="text-sm">WOD 2 · {referenceSchedule(category,"2").times.join(" · ")}</p>
                  </article>)}
                </div>
                <p className="mt-4 text-sm text-slate-300">{t("publicSchedule.lunch")}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-14">
              {[...eventGroups.values()].map((eventHeats) => {
                const event = eventHeats[0];
                // The public heat DTO has no category field: use the actual assignments.
                // Empty or legacy mixed heats stay visible without inventing a division.
                const categoryGroups = new Map<
                  string,
                  {
                    name: string;
                    categoryId?: number;
                    order: number;
                    heats: typeof heats;
                  }
                >();
                for (const heat of eventHeats) {
                  const ids = [
                    ...new Set(heat.assignments.map((a) => a.categoryId)),
                  ].sort((a, b) => a - b);
                  const key = ids.join("-") || "pending";
                  const categoryId = ids.length === 1 ? ids[0] : undefined;
                  const names = [
                    ...new Set(heat.assignments.map((a) => a.categoryName)),
                  ];
                  const group = categoryGroups.get(key) ?? {
                    name:
                      names.join(" / ") || t("publicSchedule.categoryPending"),
                    categoryId,
                    order:
                      categories.find((c) => c.id === categoryId)
                        ?.displayOrder ?? Number.MAX_SAFE_INTEGER,
                    heats: [],
                  };
                  group.heats.push(heat);
                  categoryGroups.set(key, group);
                }

                return (
                  <section key={event.eventId}>
                    <header className="flex flex-col gap-4 border-b border-white/12 pb-5 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="sivar-kicker">
                          {t("publicSchedule.event", {
                            eventCode: event.eventCode,
                          })}
                        </p>
                        <h2 className="sivar-display mt-3 text-4xl text-[#f2f0eb] sm:text-5xl">
                          {event.eventName}
                        </h2>
                      </div>

                      <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-white/45">
                        <CalendarClock
                          className="h-4 w-4 text-[#29d9ff]"
                          aria-hidden="true"
                        />
                        {t("publicSchedule.heatCount", {
                          count: eventHeats.length,
                        })}
                      </p>
                    </header>

                    <div className="mt-5 space-y-3">
                      {[...categoryGroups.entries()]
                        .sort((a, b) => a[1].order - b[1].order)
                        .map(([key, group]) => (
                          <CollapsibleSection
                            key={key}
                            id={`heat-category-${event.eventId}-${key}`}
                            categoryId={group.categoryId}
                            title={
                              <div>
                                <h3 className="sivar-display text-3xl text-[#f2f0eb]">
                                  {group.name}
                                </h3>
                                <p className="mt-1 text-sm text-white/50">
                                  {t("publicSchedule.heatCount", {
                                    count: group.heats.length,
                                  })}
                                </p>
                              </div>
                            }
                          >
                            <div className="grid items-start gap-4 p-3 sm:p-5 xl:grid-cols-2">
                              {group.heats.map((heat) => {
                                const scheduledTime = heat.scheduledTime
                                  ? format.dateTime(
                                      competitionDateTime(heat.scheduledTime),
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                        hour12: true,
                                        timeZone: competitionTimeZone,
                                      },
                                    )
                                  : t("publicSchedule.timeTba");

                                return (
                                  <article
                                    key={heat.id}
                                    className="overflow-hidden border border-white/12 bg-[#0b0b0b]"
                                  >
                                    <div className="flex flex-col gap-4 border-b border-white/10 bg-white/[0.025] p-5 sm:flex-row sm:items-start sm:justify-between">
                                      <div>
                                        <h3 className="sivar-display text-3xl text-white">
                                          {heat.name}
                                        </h3>
                                        <p className="mt-2 flex items-center gap-2 text-sm font-bold text-white/60">
                                          <Clock3
                                            className="h-4 w-4 text-[#29d9ff]"
                                            aria-hidden="true"
                                          />
                                          {scheduledTime}
                                        </p>
                                      </div>

                                      <span
                                        className={`self-start border px-3 py-1 text-xs font-black uppercase tracking-[0.08em] ${statusClassName(heat.status)}`}
                                      >
                                        {t(statusMessageKeys[heat.status])}
                                      </span>
                                    </div>

                                    <div className="p-4 sm:p-5">
                                      {heat.assignments.length === 0 ? (
                                        <p className="border border-dashed border-white/12 px-4 py-7 text-center text-sm text-white/40">
                                          {t(
                                            "publicSchedule.assignmentsPending",
                                          )}
                                        </p>
                                      ) : (
                                        <ul className="divide-y divide-white/8 border border-white/10">
                                          {heat.assignments.map(
                                            (assignment) => (
                                              <li
                                                key={assignment.id}
                                                className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 px-3 py-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:px-4"
                                              >
                                                <p className="text-xs font-black uppercase tracking-[0.06em] text-[#29d9ff] sm:text-sm">
                                                  {t(
                                                    "publicSchedule.laneStation",
                                                    {
                                                      position:
                                                        assignment.positionNumber,
                                                    },
                                                  )}
                                                </p>
                                                <div className="min-w-0">
                                                  <p className="truncate text-sm font-black text-white sm:text-base">
                                                    {assignment.bibNumber
                                                      ? `#${assignment.bibNumber} · `
                                                      : ""}
                                                    {assignment.athleteName}
                                                  </p>
                                                  <p className="mt-0.5 truncate text-xs text-white/40">
                                                    {assignment.categoryName}
                                                  </p>
                                                </div>
                                              </li>
                                            ),
                                          )}
                                        </ul>
                                      )}

                                      <p className="mt-4 flex items-center justify-end gap-2 text-xs font-bold uppercase tracking-[0.08em] text-white/35">
                                        <Users
                                          className="h-4 w-4"
                                          aria-hidden="true"
                                        />
                                        {heat.assignedCount}/{heat.capacity}
                                      </p>
                                    </div>
                                  </article>
                                );
                              })}
                            </div>
                          </CollapsibleSection>
                        ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <PublicPageFooter />
    </main>
  );
}
