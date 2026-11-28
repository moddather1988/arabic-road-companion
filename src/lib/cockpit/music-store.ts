import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { clampVolume, prevAction, titleFromFilename, wrapIndex } from "./media-rules";
import { STATIONS, stationAt } from "./radio-stations";

export { formatClock } from "./media-rules";

/** A song the driver picked from the device. Lives only for this session (object URL). */
export interface LibTrack {
  id: string;
  title: string;
  url: string;
  hue: number;
  duration: number | null;
}

export type Source = "library" | "radio";
export type Status = "idle" | "loading" | "playing" | "paused" | "error";

interface MusicStore {
  source: Source; // what is loaded in the player
  tracks: LibTrack[];
  index: number;
  stationIndex: number;
  status: Status;
  position: number;
  duration: number; // 0 for live radio
  volume: number;
  addFiles: (files: Iterable<File>) => void;
  clearLibrary: () => void;
  playTrack: (i: number) => void;
  playStation: (i: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  setVolume: (v: number) => void;
}

let audio: HTMLAudioElement | null = null;
let idSeq = 0;

function getAudio(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  a.preload = "auto";
  a.volume = useMusic.getState().volume / 100;
  const patch = (p: Partial<MusicStore>) => useMusic.setState(p);
  a.addEventListener("timeupdate", () => {
    patch({ position: a.currentTime });
    updatePositionState();
  });
  a.addEventListener("durationchange", () => patch({ duration: Number.isFinite(a.duration) ? a.duration : 0 }));
  a.addEventListener("waiting", () => patch({ status: "loading" }));
  a.addEventListener("playing", () => patch({ status: "playing" }));
  a.addEventListener("pause", () => {
    if (useMusic.getState().status !== "error") patch({ status: "paused" });
  });
  a.addEventListener("error", () => patch({ status: "error" }));
  a.addEventListener("ended", () => {
    const s = useMusic.getState();
    if (s.source === "library" && s.tracks.length > 1) s.next();
    else patch({ status: "paused", position: 0 });
  });
  setupMediaSession();
  audio = a;
  return a;
}

function load(url: string) {
  const a = getAudio();
  a.src = url;
  useMusic.setState({ status: "loading", position: 0, duration: 0 });
  a.play().catch((err: unknown) => {
    // AbortError = a newer load replaced this one; not a failure.
    if (err instanceof DOMException && err.name === "AbortError") return;
    useMusic.setState({ status: "error" });
  });
  updateMetadata();
}

function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const ms = navigator.mediaSession;
  const on = (action: MediaSessionAction, fn: MediaSessionActionHandler) => {
    try {
      ms.setActionHandler(action, fn);
    } catch {
      /* action unsupported on this device */
    }
  };
  on("play", () => {
    if (!audio || audio.paused) useMusic.getState().toggle();
  });
  on("pause", () => audio?.pause());
  on("stop", () => audio?.pause());
  on("nexttrack", () => useMusic.getState().next());
  on("previoustrack", () => useMusic.getState().prev());
  on("seekto", (d) => d.seekTime !== undefined && useMusic.getState().seek(d.seekTime));
}

function updateMetadata() {
  if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
  const s = useMusic.getState();
  const artwork = [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }];
  if (s.source === "radio") {
    const st = stationAt(s.stationIndex);
    navigator.mediaSession.metadata = new MediaMetadata({ title: st.name, artist: st.nameEn, album: "Live radio", artwork });
  } else {
    const tr = s.tracks[s.index];
    navigator.mediaSession.metadata = tr ? new MediaMetadata({ title: tr.title, artist: "Gardenia", artwork }) : null;
  }
}

function updatePositionState() {
  if (!audio || !("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
  const s = useMusic.getState();
  if (s.source !== "library" || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
  try {
    navigator.mediaSession.setPositionState({
      duration: audio.duration,
      position: Math.min(audio.currentTime, audio.duration),
      playbackRate: audio.playbackRate,
    });
  } catch {
    /* ignore */
  }
}

function probeDuration(track: LibTrack) {
  const probe = new Audio();
  probe.preload = "metadata";
  probe.addEventListener("loadedmetadata", () => {
    const d = Number.isFinite(probe.duration) ? probe.duration : null;
    useMusic.setState((s) => ({ tracks: s.tracks.map((t) => (t.id === track.id ? { ...t, duration: d } : t)) }));
    probe.src = "";
  });
  probe.src = track.url;
}

export const useMusic = create<MusicStore>()((set, get) => ({
  source: "library",
  tracks: [],
  index: 0,
  stationIndex: 0,
  status: "idle",
  position: 0,
  duration: 0,
  volume: 60,

  addFiles: (files) => {
    const added: LibTrack[] = [];
    for (const f of files) {
      if (!f.type.startsWith("audio/") && !/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(f.name)) continue;
      const n = get().tracks.length + added.length;
      added.push({ id: `t${++idSeq}`, title: titleFromFilename(f.name), url: URL.createObjectURL(f), hue: 160 + ((n * 23) % 100), duration: null });
    }
    if (!added.length) return;
    set((s) => ({ tracks: [...s.tracks, ...added] }));
    added.forEach(probeDuration);
  },

  clearLibrary: () => {
    const s = get();
    if (s.source === "library" && audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      set({ status: "idle", position: 0, duration: 0 });
    }
    s.tracks.forEach((t) => URL.revokeObjectURL(t.url));
    set({ tracks: [], index: 0 });
    updateMetadata();
  },

  playTrack: (i) => {
    const tr = get().tracks[i];
    if (!tr) return;
    set({ source: "library", index: i });
    load(tr.url);
  },

  playStation: (i) => {
    const idx = wrapIndex(i, STATIONS.length);
    set({ source: "radio", stationIndex: idx });
    load(stationAt(idx).url);
  },

  toggle: () => {
    const s = get();
    const a = audio;
    if (a && a.src && s.status !== "error" && s.status !== "idle") {
      if (a.paused) {
        if (s.source === "radio") load(stationAt(s.stationIndex).url); // rejoin the live stream
        else a.play().catch(() => set({ status: "error" }));
      } else a.pause();
      return;
    }
    // Nothing loaded yet (or last attempt failed): start the current item.
    if (s.source === "radio") get().playStation(s.stationIndex);
    else if (s.tracks.length) get().playTrack(s.index);
  },

  next: () => {
    const s = get();
    if (s.source === "radio") get().playStation(s.stationIndex + 1);
    else if (s.tracks.length) get().playTrack(wrapIndex(s.index + 1, s.tracks.length));
  },

  prev: () => {
    const s = get();
    if (s.source === "radio") return get().playStation(s.stationIndex - 1);
    if (!s.tracks.length) return;
    const act = prevAction(s.position, s.index, s.tracks.length);
    if (act.kind === "restart") get().seek(0);
    else get().playTrack(act.index);
  },

  seek: (sec) => {
    const s = get();
    if (s.source !== "library" || !audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(Math.max(0, sec), audio.duration);
    set({ position: audio.currentTime });
  },

  setVolume: (v) => {
    const vol = clampVolume(v);
    if (audio) audio.volume = vol / 100;
    set({ volume: vol });
  },
}));

/** Current item for display, whichever source is loaded. */
export function useNowPlaying() {
  return useMusic(
    useShallow((s): NowPlaying => {
      if (s.source === "radio") {
        const st = stationAt(s.stationIndex);
        return { kind: "radio", title: st.name, subtitle: st.nameEn, hue: st.hue };
      }
      const tr = s.tracks[s.index];
      return tr
        ? { kind: "library", title: tr.title, subtitle: null, hue: tr.hue }
        : { kind: "empty", title: null, subtitle: null, hue: 188 };
    }),
  );
}

export interface NowPlaying {
  kind: "radio" | "library" | "empty";
  title: string | null;
  subtitle: string | null;
  hue: number;
}
