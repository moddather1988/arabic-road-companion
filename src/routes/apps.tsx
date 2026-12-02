import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Plus, History, Camera, CircleGauge, CloudSun, Gauge, Globe, LayoutGrid, MapPin, MoonStar, Music2, Phone, Radio, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MAX_DOCK, useSettings, type DockId } from "@/lib/cockpit/settings-store";
import { ScreenShell } from "@/components/launcher/ScreenShell";
import { useT, type TKey } from "@/lib/cockpit/i18n";

export const Route = createFileRoute("/apps")({
  head: () => ({
    meta: [
      { title: "التطبيقات — جاردينيا سمارت كار" },
      { name: "description", content: "جميع تطبيقات واجهة السيارة." },
      { property: "og:title", content: "التطبيقات — جاردينيا سمارت كار" },
      { property: "og:description", content: "اختصارات التطبيقات في شاشة السيارة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppsScreen,
});

type Tile = { id?: DockId; icon: typeof Radio; label: TKey; to?: "/" | "/settings" | "/radio" | "/music" | "/phone" | "/maps" | "/trips" | "/weather" | "/camera" };
const TILES: Tile[] = [
  { icon: Gauge, id: "home", label: "home", to: "/" },
  { icon: MapPin, id: "maps", label: "maps", to: "/maps" },
  { icon: Music2, id: "music", label: "music", to: "/music" },
  { icon: Radio, id: "radio", label: "radio", to: "/radio" },
  { icon: Phone, id: "phone", label: "phone", to: "/phone" },
  { icon: Settings, id: "settings", label: "settings", to: "/settings" },
  { icon: History, id: "trips", label: "tripHistory", to: "/trips" },
  { icon: MoonStar, id: "prayer", label: "prayerTimes", to: "/" },
  { icon: CloudSun, id: "weather", label: "weather", to: "/weather" },
  { icon: Camera, id: "camera", label: "cameras", to: "/camera" },
  { icon: CircleGauge, id: "tires", label: "tires" },
  { icon: Globe, id: "browser", label: "browser" },
];

function AppsScreen() {
  const { t } = useT();
  const order = useSettings((s) => s.dockOrder);
  const addDock = useSettings((s) => s.addDock);
  const cls = "press glass flex flex-col items-center justify-center gap-2 rounded-2xl py-5 hover:glow-ring";
  return (
    <ScreenShell title={t("allApps")} icon={LayoutGrid}>
      <div className="grid grid-cols-6 gap-3">
        {TILES.map((tile) => {
          const Icon = tile.icon;
          const inner = (
            <>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Icon className="size-6" />
              </span>
              <span className="text-sm font-bold">{t(tile.label)}</span>
              {!tile.to && <span className="text-[10px] text-muted-foreground">{t("comingSoon")}</span>}
            </>
          );
          const pinned = tile.id ? order.includes(tile.id) : false;
          const full = order.length >= MAX_DOCK;
          return (
            <div key={tile.label} className="relative min-w-0">
              {tile.to ? (
                <Button asChild variant="ghost" className={`${cls} h-[146px] w-full whitespace-normal`}>
                  <Link to={tile.to}>{inner}</Link>
                </Button>
              ) : (
                <Button variant="ghost" className={`${cls} h-[146px] w-full whitespace-normal`} onClick={() => toast(t("comingSoon"))}>
                  {inner}
                </Button>
              )}
              {tile.id && (
                <Button
                  variant={pinned ? "secondary" : "outline"}
                  size="icon"
                  className="absolute end-1 top-1 size-8 text-primary"
                  aria-label={`${t(pinned ? "pinned" : "addToDock")} ${t(tile.label)}`}
                  title={pinned ? t("pinned") : full ? t("dockFull") : t("addToDock")}
                  disabled={pinned || full}
                  onClick={() => {
                    if (tile.id) addDock(tile.id);
                  }}
                >
                  {pinned ? <Check /> : <Plus />}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </ScreenShell>
  );
}
