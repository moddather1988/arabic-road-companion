/** Pure playback rules shared by the music store (covered by tests). */

/** "Previous" restarts the current song when more than this many seconds have played. */
export const RESTART_THRESHOLD_SEC = 3;

export type PrevAction = { kind: "restart" } | { kind: "go"; index: number };

export function prevAction(position: number, index: number, length: number): PrevAction {
  if (position > RESTART_THRESHOLD_SEC) return { kind: "restart" };
  return { kind: "go", index: wrapIndex(index - 1, length) };
}

export function wrapIndex(i: number, length: number): number {
  if (length <= 0) return 0;
  return ((i % length) + length) % length;
}

/** "02 - My Song.mp3" -> "My Song" */
export function titleFromFilename(name: string): string {
  const base = name.replace(/\.[a-z0-9]{2,5}$/i, "");
  const cleaned = base.replace(/^\s*\d{1,3}\s*[-._)]\s*/, "").replace(/[_]+/g, " ").trim();
  return cleaned || base || name;
}

export function clampVolume(v: number): number {
  return Math.min(100, Math.max(0, Math.round(v)));
}

export function formatClock(sec: number) {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}
