import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type DockId =
  | "radio" | "music" | "apps" | "phone" | "maps"
  | "home" | "settings" | "trips" | "weather" | "camera" | "tires" | "browser" | "prayer";
export type ThemeMode = "night" | "day" | "auto";
export type Lang = "ar" | "en";
export type SceneId = "oasis" | "desert" | "minimal" | "city" | "coast" | "mountains";
export type TextSize = "sm" | "md" | "lg";
export type SpeedSource = "demo" | "gps";
export type WidgetId = "trip" | "prayer" | "music" | "weather";

export const DEFAULT_DOCK: DockId[] = ["radio", "music", "apps", "phone", "maps"];
export const MAX_DOCK = 8;

/** Add an app to the dock (end), ignoring duplicates and the size cap. */
export function addDockItem(list: DockId[], id: DockId): DockId[] {
  if (list.includes(id) || list.length >= MAX_DOCK) return list;
  return [...list, id];
}

/** Remove an app from the dock; "apps" always stays so every app remains reachable. */
export function removeDockItem(list: DockId[], id: DockId): DockId[] {
  if (id === "apps") return list;
  return list.filter((x) => x !== id);
}

const DOCK_IDS: DockId[] = [
  "radio", "music", "apps", "phone", "maps", "home", "settings", "trips", "weather", "camera", "tires", "browser", "prayer",
];

/** Clean a saved dock order: drop unknown/duplicate ids, keep "apps", respect the cap. */
export function sanitizeDock(saved: unknown): DockId[] {
  if (!Array.isArray(saved)) return DEFAULT_DOCK;
  const out: DockId[] = [];
  for (const id of saved) {
    if (DOCK_IDS.includes(id as DockId) && !out.includes(id as DockId)) out.push(id as DockId);
  }
  if (!out.includes("apps")) out.unshift("apps");
  return out.slice(0, MAX_DOCK);
}

export interface SettingsState {
  theme: ThemeMode;
  lang: Lang;
  scene: SceneId;
  brightness: number; // 40..100
  textSize: TextSize;
  gaugeScale: number; // 0.85..1.1
  widgets: Record<WidgetId, boolean>;
  dockOrder: DockId[];
  speedSource: SpeedSource;
  fuelRate: number; // assumed litres per 100 km
  fuelPrice: number; // currency per litre
  set: (patch: Partial<Omit<SettingsState, "set" | "toggleWidget" | "moveDock" | "addDock" | "removeDock" | "reset">>) => void;
  toggleWidget: (id: WidgetId) => void;
  moveDock: (id: DockId, delta: -1 | 1) => void;
  addDock: (id: DockId) => void;
  removeDock: (id: DockId) => void;
  reset: () => void;
}

const defaults = {
  theme: "night" as ThemeMode,
  lang: "ar" as Lang,
  scene: "oasis" as SceneId,
  brightness: 100,
  textSize: "md" as TextSize,
  gaugeScale: 1,
  widgets: { trip: true, prayer: true, music: true, weather: true },
  dockOrder: DEFAULT_DOCK,
  speedSource: "demo" as SpeedSource,
  fuelRate: 8.5,
  fuelPrice: 22.5,
};

export function moveItem<T>(list: T[], item: T, delta: -1 | 1): T[] {
  const i = list.indexOf(item);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  const a = next[i] as T;
  next[i] = next[j] as T;
  next[j] = a;
  return next;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,
      set: (patch) => set(patch),
      toggleWidget: (id) => set((s) => ({ widgets: { ...s.widgets, [id]: !s.widgets[id] } })),
      moveDock: (id, delta) => set((s) => ({ dockOrder: moveItem(s.dockOrder, id, delta) })),
      addDock: (id) => set((s) => ({ dockOrder: addDockItem(s.dockOrder, id) })),
      removeDock: (id) => set((s) => ({ dockOrder: removeDockItem(s.dockOrder, id) })),
      reset: () => set({ ...defaults }),
    }),
    {
      name: "gardenia-settings",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 2,
      partialize: ({ set: _s, toggleWidget: _t, moveDock: _m, addDock: _a, removeDock: _r, reset: _x, ...rest }) => rest,
      // Restore the driver's saved dock order on launch, cleaned of anything invalid.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>;
        return { ...current, ...p, dockOrder: sanitizeDock(p.dockOrder ?? current.dockOrder) };
      },
      // v1: the owner's real fuel figures replace the old placeholder defaults.
      migrate: (old, from) => {
        const o = (old ?? {}) as Partial<SettingsState>;
        if (from < 1) {
          if (o.fuelRate === 7.5) o.fuelRate = defaults.fuelRate;
          if (o.fuelPrice === 17.75) o.fuelPrice = defaults.fuelPrice;
        }
        // v2: fuel price updated by the owner to 22.5.
        if (from < 2 && (o.fuelPrice === 22.25 || o.fuelPrice === 17.75)) o.fuelPrice = defaults.fuelPrice;
        return o as SettingsState;
      },
    },
  ),
);

/** Resolve "auto" to day/night from the local hour (sunrise/sunset hook-in point for later). */
export function resolveTheme(mode: ThemeMode, now: Date): "night" | "day" {
  if (mode !== "auto") return mode;
  const h = now.getHours();
  return h >= 6 && h < 18 ? "day" : "night";
}
