import { requestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/messages";
import { Clock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { DashboardData } from "../server/overview";
import { bookedMinutes, type OverviewBooking, weekDelta } from "../overview";

function Tile({ label, value, children, desktopOnly }: { label: string; value: number; children: ReactNode; desktopOnly?: boolean }) {
  return (
    <Card
      className={cn(
        "gap-1 rounded-[12px] border border-border px-4 py-3.5 ring-0 md:gap-1.5 md:px-5 md:py-[18px]",
        desktopOnly && "hidden md:flex",
      )}
    >
      <span className="text-xs text-muted-foreground md:text-[13px]">{label}</span>
      <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums md:text-[28px] md:leading-9">{value}</span>
      <span className="hidden text-xs md:block">{children}</span>
    </Card>
  );
}

const meetings = (n: number) => `${n} meeting${n === 1 ? "" : "s"}`;

/** The four numbers across the top (two on phones, plus a pending banner). */
export async function StatTiles({ today, data }: { today: OverviewBooking[]; data: DashboardData }) {
  const locale = await requestLocale();
  const t = (message: string, values?: Record<string, string | number>) => translate(locale, message, values);
  const minutes = today.reduce((sum, b) => sum + Math.round((b.endAt - b.startAt) / 60_000), 0);
  const delta = weekDelta(data.week.count, data.week.previous);
  const localized = locale === "fr" || locale === "ru";
  const diff = data.week.count - data.week.previous;
  return (
    <>
      <section aria-label={t("At a glance")} className="grid grid-cols-2 gap-2.5 md:gap-4 xl:grid-cols-4">
        <Tile label={t("Today")} value={today.length}>
          <span className="text-muted-foreground">
            {localized ? t("Meetings: {count}", { count: today.length }) : meetings(today.length)} · {bookedMinutes(minutes)} {t("booked")}
          </span>
        </Tile>
        <Tile label={t("This week")} value={data.week.count}>
          <span className={delta.tone === "up" ? "text-success" : "text-muted-foreground"}>{localized ? diff > 0 ? t("{count} more than last week", { count: diff }) : diff < 0 ? t("{count} fewer than last week", { count: -diff }) : t("Same as last week") : delta.text}</span>
        </Tile>
        <Tile label={t("Needs confirmation")} value={data.pendingCount} desktopOnly>
          {data.pendingCount > 0 ? (
            <Link href="/bookings?tab=unconfirmed" className="font-medium text-highlight-text hover:underline">
              {t("Review requests")} →
            </Link>
          ) : (
            <span className="text-muted-foreground">{t("All caught up")}</span>
          )}
        </Tile>
        <Tile label={t("No-shows · 30 days")} value={data.noShows.count} desktopOnly>
          <span className="text-muted-foreground">{data.noShows.of > 0 ? localized ? t("of {count} meetings", { count: data.noShows.of }) : `of ${meetings(data.noShows.of)}` : t("No past meetings yet")}</span>
        </Tile>
      </section>
      {data.pendingCount > 0 && (
        <Link
          href="/bookings?tab=unconfirmed"
          className="flex min-h-14 items-center gap-3 rounded-[12px] bg-warning px-4 py-3 text-warning-foreground md:hidden"
        >
          <Clock className="size-[18px] shrink-0" aria-hidden />
          <span className="flex-1 text-sm font-medium">
            {localized ? t("Pending confirmation: {count}", { count: data.pendingCount }) : `${data.pendingCount} booking${data.pendingCount === 1 ? "" : "s"} need${data.pendingCount === 1 ? "s" : ""} confirmation`}
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}
    </>
  );
}
