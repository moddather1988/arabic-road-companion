import { createFileRoute } from "@tanstack/react-router";
import { History, Trash2 } from "lucide-react";
import { ScreenShell } from "@/components/launcher/ScreenShell";
import { localeFor, useT } from "@/lib/cockpit/i18n";
import { formatDuration, tripTotals, useTripHistory } from "@/lib/cockpit/trip-history";

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [
      { title: "سجل الرحلات — جاردينيا سمارت كار" },
      { name: "description", content: "راجع رحلاتك المحفوظة: المسافة والمدة ومتوسط السرعة وتكلفة الوقود التقديرية." },
      { property: "og:title", content: "سجل الرحلات — جاردينيا سمارت كار" },
      { property: "og:description", content: "مراجعة الرحلات المكتملة في شاشة السيارة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TripsScreen,
});

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-1">
        <span className="font-display text-xl font-bold tnum">{value}</span>
        <span className="text-[11px] text-muted-foreground">{unit}</span>
      </span>
    </div>
  );
}

function TripsScreen() {
  const { t, lang } = useT();
  const trips = useTripHistory((s) => s.trips);
  const remove = useTripHistory((s) => s.remove);
  const clear = useTripHistory((s) => s.clear);
  const tot = tripTotals(trips);
  const fmt = new Intl.DateTimeFormat(localeFor(lang), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <ScreenShell title={t("tripHistory")} icon={History} note={t("historyNote")}>
      {trips.length === 0 ? (
        <div className="flex h-full items-center justify-center text-center text-muted-foreground">{t("noTrips")}</div>
      ) : (
        <div className="flex h-full flex-col gap-3">
          <div className="glass flex items-center justify-between rounded-2xl px-5 py-3">
            <span className="font-extrabold text-primary">
              {t("totals")} · {tot.count} {t("trips")}
            </span>
            <Stat label={t("distance")} value={tot.distanceKm.toFixed(1)} unit={t("km")} />
            <Stat label={t("duration")} value={formatDuration(tot.drivingSec)} unit={t("hr")} />
            <Stat label={t("avgSpeed")} value={tot.avgSpeed.toFixed(0)} unit={t("kmh")} />
            <Stat label={t("fuelCost")} value={tot.fuelCost.toFixed(1)} unit={t("currency")} />
            <button onClick={() => confirm(t("clearHistory") + "?") && clear()} className="press rounded-lg px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-destructive">
              {t("clearHistory")}
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pe-1">
            {trips.map((trip) => (
              <div key={trip.id} className="glass flex items-center justify-between gap-4 rounded-2xl px-5 py-2.5">
                <div className="flex w-40 flex-col">
                  <span className="font-bold">{fmt.format(trip.endedAt)}</span>
                  <span className="self-start rounded-full border border-alert/40 px-2 text-[10px] font-bold text-alert">
                    {trip.source === "demo" ? t("demoData") : t("gpsData")}
                  </span>
                </div>
                <Stat label={t("distance")} value={trip.distanceKm.toFixed(1)} unit={t("km")} />
                <Stat label={t("duration")} value={formatDuration(trip.drivingSec)} unit={t("hr")} />
                <Stat label={t("avgSpeed")} value={trip.avgSpeed.toFixed(0)} unit={t("kmh")} />
                <Stat label={`${t("fuelCost")} (${t("estimated")})`} value={trip.fuelCost.toFixed(1)} unit={t("currency")} />
                <button onClick={() => remove(trip.id)} className="press rounded-lg p-2 text-muted-foreground hover:text-destructive" aria-label={t("deleteTrip")}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </ScreenShell>
  );
}
