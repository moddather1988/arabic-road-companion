import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Camera, Check, CircleGauge, CloudSun, Gauge, Globe, History, LayoutGrid, MapPin, MoonStar, Music2, Phone, Plus, Radio, Settings, X,
} from "lucide-react";
import { Fragment, useRef, useState } from "react";
import { toast } from "sonner";
import { useT, type TKey } from "@/lib/cockpit/i18n";
import { MAX_DOCK, moveItem, useSettings, type DockId } from "@/lib/cockpit/settings-store";
import { cn } from "@/lib/utils";

export type AppRoute =
  "/" | "/radio" | "/music" | "/apps" | "/phone" | "/maps" | "/settings" | "/trips" | "/weather" | "/camera";

/** Every launcher app that can be pinned to the dock. */
export const DOCK_META: Record<DockId, { icon: typeof Radio; label: TKey; to: AppRoute }> = {
  radio: { icon: Radio, label: "radio", to: "/radio" },
  music: { icon: Music2, label: "music", to: "/music" },
  apps: { icon: LayoutGrid, label: "apps", to: "/apps" },
  phone: { icon: Phone, label: "phone", to: "/phone" },
  maps: { icon: MapPin, label: "maps", to: "/maps" },
  home: { icon: Gauge, label: "home", to: "/" },
  settings: { icon: Settings, label: "settings", to: "/settings" },
  trips: { icon: History, label: "tripHistory", to: "/trips" },
  prayer: { icon: MoonStar, label: "prayerTimes", to: "/" },
  weather: { icon: CloudSun, label: "weather", to: "/weather" },
  camera: { icon: Camera, label: "cameras", to: "/camera" },
  tires: { icon: CircleGauge, label: "tires", to: "/apps" },
  browser: { icon: Globe, label: "browser", to: "/apps" },
};
export const ALL_APPS = Object.keys(DOCK_META) as DockId[];

/**
 * Bottom dock. Drag an icon left/right and it follows the finger, swapping places as it passes
 * neighbours. Long-press (or the + button) enters edit mode to add or remove shortcuts.
 */
export function Dock() {
  const order = useSettings((s) => s.dockOrder);
  const setS = useSettings((s) => s.set);
  const removeDock = useSettings((s) => s.removeDock);
  const addDock = useSettings((s) => s.addDock);
  const { t } = useT();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [editing, setEditing] = useState(false);
  const [picker, setPicker] = useState(false);
  const [drag, setDrag] = useState<{ id: DockId; dx: number } | null>(null);
  const g = useRef<{ id: DockId; x0: number; moved: boolean; timer: number; w: number; scale: number } | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const onDown = (id: DockId, e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / el.offsetWidth || 1; // the stage is CSS-scaled
    el.setPointerCapture(e.pointerId);
    const timer = window.setTimeout(() => {
      if (g.current && !g.current.moved) {
        g.current.moved = true;
        setEditing(true);
      }
    }, 550);
    g.current = { id, x0: e.clientX, moved: false, timer, w: rect.width / scale + 2, scale };
  };
  const onMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s) return;
    let dx = (e.clientX - s.x0) / s.scale;
    if (!s.moved && Math.abs(dx) < 8) return;
    if (!s.moved) window.clearTimeout(s.timer);
    s.moved = true;
    const rtl = getComputedStyle(navRef.current ?? document.body).direction === "rtl";
    // visual right in RTL means an earlier index
    const list = useSettings.getState().dockOrder;
    if (Math.abs(dx) > s.w / 2) {
      const dir = dx > 0 ? 1 : -1;
      const delta = (rtl ? -dir : dir) as -1 | 1;
      const next = moveItem(list, s.id, delta);
      if (next !== list) {
        setS({ dockOrder: next });
        s.x0 += dir * s.w * s.scale;
        dx -= dir * s.w;
      }
    }
    setDrag({ id: s.id, dx });
  };
  const onUp = (id: DockId) => {
    const s = g.current;
    g.current = null;
    setDrag(null);
    if (!s) return;
    window.clearTimeout(s.timer);
    if (!s.moved && !editing) navigate({ to: DOCK_META[id].to });
  };

  const available = ALL_APPS.filter((a) => !order.includes(a));

  return (
    <nav ref={navRef} className="glass relative flex h-[88px] shrink-0 items-stretch rounded-2xl px-2">
      {order.map((id, i) => {
        const m = DOCK_META[id];
        const Icon = m.icon;
        const active = path === m.to && (m.to !== "/apps" || id === "apps");
        const dragging = drag?.id === id;
        return (
          <Fragment key={id}>
            {i > 0 && <span className="my-5 w-[2px] shrink-0 rounded-full bg-primary/50" aria-hidden />}
            <div className="relative flex min-w-0 flex-1">
              <button
                type="button"
                aria-label={t(m.label)}
                onPointerDown={(e) => onDown(id, e)}
                onPointerMove={onMove}
                onPointerUp={() => onUp(id)}
                onPointerCancel={() => onUp(id)}
                onContextMenu={(e) => e.preventDefault()}
                style={{ transform: dragging ? `translateX(${drag.dx}px) scale(1.08)` : undefined, touchAction: "none" }}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-xl text-foreground",
                  dragging ? "z-10 bg-primary/15 shadow-[var(--shadow-glow)]" : "press transition-transform duration-200",
                  active && "text-primary glow-text",
                  editing && !dragging && "animate-soft-pulse",
                )}
              >
                <Icon className={cn("shrink-0", order.length > 6 ? "size-6" : "size-7")} strokeWidth={1.7} />
                <span className={cn("truncate font-bold leading-none", order.length > 6 ? "text-sm" : "text-lg")}>
                  {t(m.label)}
                </span>
                <span
                  className={cn(
                    "absolute bottom-1.5 h-[3px] rounded-full bg-primary transition-all duration-300",
                    active ? "w-10 opacity-100" : "w-0 opacity-0",
                  )}
                />
              </button>
              {editing && id !== "apps" && (
                <button
                  type="button"
                  aria-label={`${t("removeFromDock")} ${t(m.label)}`}
                  onClick={() => removeDock(id)}
                  className="press absolute top-1 end-1 flex size-6 items-center justify-center rounded-full bg-destructive text-white"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </Fragment>
        );
      })}

      <span className="my-5 w-[2px] shrink-0 rounded-full bg-primary/25" aria-hidden />
      <div className="flex shrink-0 flex-col items-center justify-center gap-1.5 px-2">
        {editing ? (
          <>
            <button type="button" onClick={() => setPicker((v) => !v)} aria-label={t("addApp")} className="icon-btn press size-9">
              <Plus className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setPicker(false);
              }}
              aria-label={t("done")}
              className="press flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"
            >
              <Check className="size-4" />
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setEditing(true)} aria-label={t("editDock")} className="icon-btn press size-10">
            <Plus className="size-5" />
          </button>
        )}
      </div>

      {editing && (
        <p className="pointer-events-none absolute -top-7 inset-x-0 text-center text-xs text-muted-foreground">{t("dockHint")}</p>
      )}

      {picker && (
        <div className="glass-strong absolute bottom-[96px] end-0 z-20 w-[420px] rounded-2xl p-3 animate-screen-in">
          <p className="mb-2 text-sm font-bold">
            {t("addApp")} <span className="text-xs text-muted-foreground">({order.length}/{MAX_DOCK})</span>
          </p>
          {available.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("allPinned")}</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {available.map((a) => {
                const Icon = DOCK_META[a].icon;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      if (order.length >= MAX_DOCK) return void toast(t("dockFull"));
                      addDock(a);
                    }}
                    className="press glass flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-bold"
                  >
                    <Icon className="size-5 text-primary" />
                    <span className="truncate">{t(DOCK_META[a].label)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
