import { createFileRoute } from "@tanstack/react-router";
import { Music2, Trash2 } from "lucide-react";
import { ScreenShell } from "@/components/launcher/ScreenShell";
import { AlbumArt } from "@/components/launcher/AlbumArt";
import { AddSongsButton, Progress, Transport, VolumeControl } from "@/components/launcher/MusicBar";
import { formatClock, useMusic } from "@/lib/cockpit/music-store";
import { useT } from "@/lib/cockpit/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/music")({
  head: () => ({
    meta: [
      { title: "الموسيقى — جاردينيا سمارت كار" },
      { name: "description", content: "تشغيل الأغاني من الجهاز في واجهة السيارة." },
      { property: "og:title", content: "الموسيقى — جاردينيا سمارت كار" },
      { property: "og:description", content: "قائمة التشغيل والتحكم في الصوت." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MusicScreen,
});

function MusicScreen() {
  const { t } = useT();
  const tracks = useMusic((s) => s.tracks);
  const index = useMusic((s) => s.index);
  const source = useMusic((s) => s.source);
  const status = useMusic((s) => s.status);
  const playTrack = useMusic((s) => s.playTrack);
  const clearLibrary = useMusic((s) => s.clearLibrary);
  const current = source === "library" ? tracks[index] : undefined;

  return (
    <ScreenShell title={t("music")} icon={Music2} note={t("musicNote")}>
      <div className="grid h-full grid-cols-[1fr_1.1fr] gap-6">
        <div className="flex flex-col items-center justify-center gap-4">
          <AlbumArt hue={current?.hue ?? 188} className="size-44 rounded-3xl shadow-[var(--shadow-glow)]" iconClass="size-16" />
          <div className="text-center">
            <div className="text-xs font-bold text-primary">
              {current ? (status === "error" ? t("playError") : t("nowPlaying")) : t("noSongs")}
            </div>
            <div className="max-w-md truncate text-2xl font-extrabold">{current?.title ?? t("nothingPlaying")}</div>
            <div className="text-sm text-muted-foreground">{current ? t("deviceSongs") : t("noSongsHint")}</div>
          </div>
          {source === "library" && (
            <div className="w-full max-w-md">
              <Progress />
            </div>
          )}
          <Transport big />
          <VolumeControl className="w-56" />
        </div>
        <div className="flex min-h-0 flex-col">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-muted-foreground">
              {t("playlist")} {tracks.length > 0 && <span className="tnum">({tracks.length})</span>}
            </h2>
            <div className="flex items-center gap-2">
              {tracks.length > 0 && (
                <button
                  onClick={clearLibrary}
                  className="press flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                  {t("clearList")}
                </button>
              )}
              <AddSongsButton />
            </div>
          </div>
          {tracks.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/25 text-center">
              <Music2 className="size-10 text-primary/60" />
              <div className="font-bold">{t("noSongs")}</div>
              <div className="text-sm text-muted-foreground">{t("noSongsHint")}</div>
            </div>
          ) : (
            <ul className="flex flex-col gap-1.5 overflow-auto">
              {tracks.map((tr, i) => {
                const active = source === "library" && i === index;
                return (
                  <li key={tr.id}>
                    <button
                      onClick={() => playTrack(i)}
                      className={cn(
                        "press flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start",
                        active ? "active-band glow-ring text-primary" : "hover:bg-primary/10",
                      )}
                    >
                      <AlbumArt hue={tr.hue} className="size-10" iconClass="size-4" />
                      <span className="min-w-0 flex-1 truncate font-bold">{tr.title}</span>
                      <span dir="ltr" className="font-display text-sm text-muted-foreground tnum">
                        {tr.duration ? formatClock(tr.duration) : "–:––"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </ScreenShell>
  );
}
