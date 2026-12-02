import { createFileRoute } from "@tanstack/react-router";
import { CloudSun, Droplets, LocateFixed, RefreshCw, Thermometer, Wind } from "lucide-react";
import { ScreenShell } from "@/components/launcher/ScreenShell";
import { weatherIcon } from "@/components/launcher/TopBar";
import { Button } from "@/components/ui/button";
import { useWeather } from "@/hooks/use-weather";
import { localeFor, useT } from "@/lib/cockpit/i18n";
import { useLocation } from "@/lib/cockpit/location-store";
import { weatherLabel } from "@/lib/cockpit/weather-rules";

export const Route = createFileRoute("/weather")({
  head: () => ({ meta: [
    { title: "الطقس — جاردينيا سمارت كار" },
    { name: "description", content: "الطقس الحالي وتوقعات الأيام القادمة حول موقعك." },
    { property: "og:title", content: "الطقس — جاردينيا سمارت كار" },
    { property: "og:description", content: "درجة الحرارة والرياح والرطوبة وتوقعات الطقس." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: WeatherScreen,
});

function WeatherScreen() {
  const { t, lang } = useT();
  const loc = useLocation();
  const { data, isPending, isError, isFetching, refetch, dataUpdatedAt } = useWeather();
  const Icon = data ? weatherIcon(data.code, data.isDay) : CloudSun;
  return (
    <ScreenShell title={t("weather")} icon={CloudSun}>
      <div className="flex h-full flex-col gap-4 overflow-auto">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <p className="font-bold">{t(loc.isDefault ? "defaultLocation" : "yourLocation")}</p>
            {loc.status === "denied" || loc.status === "unavailable" ? <p className="text-xs text-alert">{t(loc.status === "denied" ? "gpsDenied" : "gpsUnavailable")}</p> : null}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" title={t("gps")} aria-label={t("gps")} disabled={loc.status === "locating"} onClick={loc.request}><LocateFixed /></Button>
            <Button variant="outline" size="icon" title={t("refresh")} aria-label={t("refresh")} disabled={isFetching} onClick={() => void refetch()}><RefreshCw className={isFetching ? "animate-spin" : ""} /></Button>
          </div>
        </div>
        {isPending ? <p className="m-auto text-muted-foreground">{t("weatherLoading")}</p> : null}
        {isError && <p role="alert" className="text-alert">{t("weatherNA")}</p>}
        {data && <>
          <div className="flex flex-1 items-center justify-around gap-6">
            <div className="flex items-center gap-5">
              <Icon className="size-20 text-primary" strokeWidth={1.2} />
              <div><p dir="ltr" className="font-display text-6xl font-bold tnum">{Math.round(data.temp)}°</p><p className="text-lg">{t(weatherLabel(data.code))}</p></div>
            </div>
            <div className="grid grid-cols-3 gap-7">
              {[
                { icon: Thermometer, label: t("feelsLike"), value: `${Math.round(data.feelsLike)}°` },
                { icon: Droplets, label: t("humidity"), value: `${data.humidity}%` },
                { icon: Wind, label: t("wind"), value: `${Math.round(data.wind)} ${t("kmh")}` },
              ].map((item) => <div key={item.label} className="flex flex-col items-center gap-2"><item.icon className="size-6 text-primary" /><span className="text-sm text-muted-foreground">{item.label}</span><strong className="text-xl tnum">{item.value}</strong></div>)}
            </div>
          </div>
          <h2 className="text-sm font-bold">{t("forecast")}</h2>
          <div className="grid grid-cols-5 gap-3">
            {data.days.map((day) => {
              const DayIcon = weatherIcon(day.code, true);
              return <div key={day.date} className="glass flex flex-col items-center gap-2 rounded-lg py-3">
                <span className="text-sm">{new Date(`${day.date}T12:00:00`).toLocaleDateString(localeFor(lang), { weekday: "short", day: "numeric" })}</span>
                <DayIcon className="size-7 text-primary" aria-label={t(weatherLabel(day.code))} />
                <span dir="ltr" className="tnum"><strong>{Math.round(day.max)}°</strong> / {Math.round(day.min)}°</span>
                <span className="text-xs text-muted-foreground">{t("rainChance")} {day.rain}%</span>
              </div>;
            })}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground"><span>{t("weatherSource")}</span><span>{t("updatedAt")} {new Date(dataUpdatedAt).toLocaleTimeString(localeFor(lang), { hour: "2-digit", minute: "2-digit" })}</span></div>
        </>}
      </div>
    </ScreenShell>
  );
}