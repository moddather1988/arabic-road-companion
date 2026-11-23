import { Link } from "@tanstack/react-router";
import { ListPlus, Loader2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { useRef } from "react";
import { Slider } from "@/components/ui/slider";
import { AlbumArt } from "./AlbumArt";
import { formatClock, useMusic, useNowPlaying } from "@/lib/cockpit/music-store";
import { useT } from "@/lib/cockpit/i18n";
import { cn } from "@/lib/utils";

const EQ = Array.from({ length: 18 }, (_, i) => i);

export function Transport({ big = false }: { big?: boolean }) {
  const { t, dir } = useT();
  const status = useMusic((s) => s.status);
  const toggle = useMusic((s) => s.toggle);
  const next = useMusic((s) => s.next);
  const prev = useMusic((s) => s.prev);
  const canPlay = useMusic((s) => s.source === "radio" || s.tracks.length > 0);
  const sz = big ? "size-7" : "size-5";
  const Prev = dir === "rtl" ? SkipForward : SkipBack;
  const Next = dir === "rtl" ? SkipBack : SkipForward;
  const Icon = status === "loading" ? Loader2 : status === "playing" ? Pause : Play;
  return (
    <div className="flex items-center gap-3">
      <button className="press rounded-full p-2 text-foreground hover:text-primary disabled:opacity-40" onClick={prev} disabled={!canPlay} aria-label={t("previous")}>
        <Prev className={sz} />
      </button>
      <button
        className={cn(
          "press flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-40",
          big ? "size-16" : "size-10",
        )}
        onClick={toggle}
        disabled={!canPlay}
        aria-label={t("playPause")}
      >
        <Icon className={cn(sz, status === "loading" && "animate-spin")} />
      </button>
      <button className="press rounded-full p-2 text-foreground hover:text-primary disabled:opacity-40" onClick={next} disabled={!canPlay} aria-label={t("next")}>
        <Next className={sz} />
      </button>
    </div>
  );
}

export function Progress() {
  const { t, dir } = useT();
  const source = useMusic((s) => s.source);
  const position = useMusic((s) => s.position);
  const duration = useMusic((s) => s.duration);
  const status = useMusic((s) => s.status);
  const seek = useMusic((s) => s.seek);

  if (source === "radio") {
    return (
      <div className="flex w-full items-center gap-2 text-[11px] font-medium text-muted-foreground tnum">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold",
            status === "playing" ? "bg-destructive/20 text-destructive" : "bg-muted text-muted-foreground",
          )}
        >
          ● {t("live")}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-primary/15">
          <div className={cn("h-full w-full origin-[inline-start] bg-primary/70", status === "playing" ? "opacity-100" : "opacity-30")} />
        </div>
        <span dir="ltr">{formatClock(position)}</span>
      </div>
    );
  }
  return (
    <div className="flex w-full items-center gap-2 text-[11px] font-medium text-muted-foreground tnum">
      <span dir="ltr">{formatClock(position)}</span>
      <Slider
        dir={dir}
        value={[Math.min(position, duration || 0)]}
        max={duration || 1}
        step={1}
        disabled={!duration}
        onValueChange={([v]) => seek(v ?? 0)}
        className="flex-1"
        aria-label={t("music")}
      />
      <span dir="ltr">{formatClock(duration)}</span>
    </div>
  );
}

export function VolumeControl({ className }: { className?: string }) {
  const { t, dir } = useT();
  const volume = useMusic((s) => s.volume);
  const setVolume = useMusic((s) => s.setVolume);
  const lastVol = useRef(60);
  return (
    <div className={cn("flex items-center gap-2 text-primary", className)}>
      <button
        className="press"
        onClick={() => {
          if (volume) {
            lastVol.current = volume;
            setVolume(0);
          } else setVolume(lastVol.current || 60);
        }}
        aria-label={t("volume")}
      >
        {volume ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
      </button>
      <Slider dir={dir} value={[volume]} max={100} step={1} onValueChange={([v]) => setVolume(v ?? 0)} aria-label={t("volume")} />
    </div>
  );
}

/** Opens the device file picker and adds the chosen audio files to the library. */
export function AddSongsButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useT();
  const addFiles = useMusic((s) => s.addFiles);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn("press flex items-center gap-2 rounded-xl bg-primary/15 px-3 py-2 text-sm font-bold text-primary hover:bg-primary/25", className)}
        aria-label={t("addSongs")}
      >
        <ListPlus className="size-5" />
        {!compact && t("addSongs")}
      </button>
      <input
        ref={input}
        type="file"
        accept="audio/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) addFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
    </>
  );
}

export function MusicBar() {
  const { t } = useT();
  const now = useNowPlaying();
  const status = useMusic((s) => s.status);
  const source = useMusic((s) => s.source);
  const subtitle =
    status === "error"
      ? t("playError")
      : now.kind === "radio"
        ? `${t("live")} · ${now.subtitle}`
        : now.kind === "library"
          ? t("deviceSongs")
          : t("noSongsHint");

  return (
    <div className="glass flex h-[64px] shrink-0 items-center gap-4 rounded-2xl px-3 animate-screen-in">
      <Link to={now.kind === "radio" ? "/radio" : "/music"} className="press flex w-[230px] items-center gap-3">
        <AlbumArt hue={now.hue} className="size-11" />
        <div className="min-w-0">
          <div className="truncate text-[15px] font-bold">{now.title ?? t("nothingPlaying")}</div>
          <div className={cn("truncate text-[11px]", status === "error" ? "text-destructive" : "text-muted-foreground")}>{subtitle}</div>
        </div>
      </Link>

      <div className="flex flex-1 items-center gap-4">
        {now.kind === "empty" ? <AddSongsButton /> : <Transport />}
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex h-3 items-center justify-center gap-[3px]" aria-hidden>
            {EQ.map((i) => (
              <span
                key={i}
                className={cn("h-3 w-[3px] rounded-full bg-primary/80", status === "playing" ? "animate-eq" : "scale-y-[0.3]")}
                style={{ animationDelay: `${(i * 73) % 600}ms` }}
              />
            ))}
          </div>
          <Progress />
        </div>
      </div>

      <VolumeControl className="w-[150px]" />

      <div className="flex rounded-xl bg-background/40 p-1 text-sm font-bold">
        <Link
          to="/music"
          className={cn("press rounded-lg px-3 py-1.5", source === "library" ? "bg-primary/20 text-primary" : "text-foreground/80 hover:text-primary")}
        >
          {t("library")}
        </Link>
        <Link
          to="/radio"
          className={cn("press rounded-lg px-3 py-1.5", source === "radio" ? "bg-primary/20 text-primary" : "text-foreground/80 hover:text-primary")}
        >
          {t("radio")}
        </Link>
      </div>
    </div>
  );
}
