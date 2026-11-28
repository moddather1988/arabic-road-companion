import { createFileRoute } from "@tanstack/react-router";
import { Radio } from "lucide-react";
import { ScreenShell } from "@/components/launcher/ScreenShell";
import { Progress, Transport, VolumeControl } from "@/components/launcher/MusicBar";
import { useMusic } from "@/lib/cockpit/music-store";
import { STATIONS, stationAt } from "@/lib/cockpit/radio-stations";
import { useT } from "@/lib/cockpit/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/radio")({
  head: () => ({
    meta: [
      { title: "الراديو — جاردينيا سمارت كار" },
      { name: "description", content: "محطات راديو مصرية مباشرة عبر الإنترنت في واجهة السيارة." },
      { property: "og:title", content: "الراديو — جاردينيا سمارت كار" },
      { property: "og:description", content: "استمع إلى محطات الراديو المصرية بثاً مباشراً." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RadioScreen,
});

function RadioScreen() {
  const { t, lang } = useT();
  const source = useMusic((s) => s.source);
  const stationIndex = useMusic((s) => s.stationIndex);
  const status = useMusic((s) => s.status);
  const playStation = useMusic((s) => s.playStation);
  const onRadio = source === "radio";
  const current = stationAt(stationIndex);

  const statusText = !onRadio
    ? t("tapToListen")
    : status === "error"
      ? t("stationError")
      : status === "loading"
        ? t("loadingAudio")
        : status === "playing"
          ? t("live")
          : t("paused");

  return (
    <ScreenShell title={t("radio")} icon={Radio} note={t("radioNote")}>
      <div className="grid h-full grid-cols-[1.1fr_1fr] gap-6">
        <div className="flex flex-col items-center justify-center gap-4">
          <div className="text-sm font-bold text-muted-foreground">{current.freq ? "FM" : t("live")}</div>
          <div className="font-display text-[84px] font-bold leading-none text-primary glow-text tnum" dir="ltr">
            {current.freq ? current.freq.toFixed(1) : "LIVE"}
          </div>
          <div className="text-center">
            <div className="text-xl font-extrabold">{lang === "ar" ? current.name : current.nameEn}</div>
            <div
              className={cn(
                "mt-1 h-5 max-w-md text-sm font-bold",
                onRadio && status === "error" ? "text-destructive" : onRadio && status === "playing" ? "text-primary" : "text-muted-foreground",
              )}
            >
              {statusText}
            </div>
          </div>
          {onRadio && (
            <div className="w-full max-w-md">
              <Progress />
            </div>
          )}
          {onRadio ? (
            <Transport big />
          ) : (
            <button
              onClick={() => playStation(stationIndex)}
              className="press rounded-full bg-primary px-8 py-3 text-lg font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
            >
              {lang === "ar" ? current.name : current.nameEn}
            </button>
          )}
          <VolumeControl className="w-56" />
        </div>
        <div className="flex min-h-0 flex-col">
          <h2 className="mb-2 text-sm font-bold text-muted-foreground">{t("stations")}</h2>
          <div className="grid grid-cols-3 gap-2 overflow-auto">
            {STATIONS.map((s, i) => {
              const active = onRadio && i === stationIndex;
              return (
                <button
                  key={s.id}
                  onClick={() => playStation(i)}
                  className={cn(
                    "press glass flex flex-col items-start rounded-xl px-3 py-2.5 text-start",
                    active && "glow-ring text-primary",
                  )}
                >
                  <span className="font-display text-xl font-bold tnum" dir="ltr">
                    {s.freq ? s.freq.toFixed(1) : "LIVE"}
                  </span>
                  <span className="truncate text-sm font-bold">{lang === "ar" ? s.name : s.nameEn}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ScreenShell>
  );
}
