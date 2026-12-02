import { createFileRoute } from "@tanstack/react-router";
import { Camera, CameraOff, FlipHorizontal2, Play, RotateCcw, ShieldAlert, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ScreenShell } from "@/components/launcher/ScreenShell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useT, type TKey } from "@/lib/cockpit/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/camera")({
  head: () => ({ meta: [
    { title: "الكاميرا الخلفية — جاردينيا سمارت كار" },
    { name: "description", content: "عرض الكاميرا المتاحة للجهاز مع اختيار المصدر وخطوط إرشادية." },
    { property: "og:title", content: "الكاميرا الخلفية — جاردينيا سمارت كار" },
    { property: "og:description", content: "عرض مباشر من كاميرا يتيحها الجهاز للمتصفح." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CameraScreen,
});

function CameraScreen() {
  const { t } = useT();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const requestId = useRef(0);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selected, setSelected] = useState("");
  const [mirror, setMirror] = useState(false);
  const [guides, setGuides] = useState(true);

  const stop = () => {
    requestId.current += 1;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setActive(false);
    setLoading(false);
  };
  useEffect(() => () => {
    requestId.current += 1;
    stream.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const start = async (deviceId = selected) => {
    stop();
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) { setError("cameraUnsupported"); return; }
    const id = requestId.current;
    setLoading(true);
    try {
      const next = await navigator.mediaDevices.getUserMedia({ audio: false, video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } } });
      if (id !== requestId.current) { next.getTracks().forEach((track) => track.stop()); return; }
      stream.current = next;
      if (video.current) {
        video.current.srcObject = next;
        await video.current.play();
      }
      if (id !== requestId.current) return;
      setActive(true);
      setLoading(false);
      const current = next.getVideoTracks()[0]?.getSettings().deviceId;
      if (current) setSelected(current);
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        if (id === requestId.current) setDevices(list.filter((device) => device.kind === "videoinput"));
      } catch { /* The feed remains usable without a device list. */ }
    } catch (err) {
      if (id !== requestId.current) return;
      // A remembered camera that vanished: fall back to any available camera once.
      if (deviceId && err instanceof DOMException && (err.name === "NotFoundError" || err.name === "OverconstrainedError")) {
        setSelected("");
        return void start("");
      }
      stop();
      setError(err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError") ? "cameraDenied" : "cameraUnavailable");
    }
  };

  return <ScreenShell title={t("cameras")} icon={Camera} note={t("cameraNote")}>
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button onClick={() => active || loading ? stop() : void start()} variant={active || loading ? "secondary" : "default"}>
            {active || loading ? <Square /> : <Play />}{t(active || loading ? "cameraStop" : "cameraStart")}
          </Button>
          {devices.length > 0 && <select aria-label={t("cameraSelect")} className="h-9 max-w-[240px] rounded-md border border-input bg-background px-2 text-sm" value={selected} disabled={loading} onChange={(event) => { const value = event.target.value; setSelected(value); if (active) void start(value); }}>
            {devices.map((device, i) => <option key={device.deviceId} value={device.deviceId}>{device.label || `${t("cameraDevice")} ${i + 1}`}</option>)}
          </select>}
        </div>
        <div className="flex items-center gap-4">
          <Button variant={mirror ? "secondary" : "outline"} size="icon" title={t("cameraMirror")} aria-label={t("cameraMirror")} aria-pressed={mirror} onClick={() => setMirror((value) => !value)}><FlipHorizontal2 /></Button>
          <label className="flex items-center gap-2 text-sm"><Switch checked={guides} onCheckedChange={setGuides} aria-label={t("cameraGuides")} />{t("cameraGuides")}</label>
        </div>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-background">
        <video ref={video} autoPlay playsInline muted className={cn("h-full w-full object-contain", mirror && "-scale-x-100", !active && "invisible")} />
        {!active && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-10 text-center text-muted-foreground">
          <CameraOff className="size-14 text-primary" strokeWidth={1.2} />
          <p role={error ? "alert" : "status"} className={cn(error && "font-bold text-foreground")}>{error ? t(error) : t(loading ? "cameraLoading" : "cameraIdle")}</p>
          {error && <div className="glass max-w-[520px] rounded-xl p-4 text-start text-sm">
            <p className="mb-2 flex items-center gap-2 font-bold text-alert"><ShieldAlert className="size-4" />{t("cameraHelpTitle")}</p>
            <ol className="list-decimal space-y-1 ps-5">
              {t(`${error}Help` as TKey).split("|").map((step) => <li key={step}>{step}</li>)}
            </ol>
            {error !== "cameraUnsupported" && <Button className="mt-3" variant="outline" onClick={() => void start()}><RotateCcw />{t("cameraRetry")}</Button>}
          </div>}
        </div>}
        {active && guides && <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" fill="none" strokeWidth="5">
          <path d="M390 200 300 330 M610 200 700 330 M350 260H650" className="stroke-success" />
          <path d="M300 330 240 410 M700 330 760 410 M280 355H720" className="stroke-alert" />
          <path d="M240 410 200 470 M760 410 800 470 M220 440H780" className="stroke-destructive" />
        </svg>}
        {active && <span className="absolute start-3 top-3 flex items-center gap-2 rounded-md bg-panel-strong px-3 py-1 text-sm"><span className="size-2 rounded-full bg-success" />{t("live")}</span>}
      </div>
      <p className="text-center text-xs text-alert">{t("cameraSafety")}</p>
    </div>
  </ScreenShell>;
}