import kiaLogo from "@/assets/kia_logo.png.asset.json";

/** Owner's name wordmark with the KIA logo the owner supplied beside it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div dir="ltr" className={`flex items-center gap-3 ${className ?? ""}`} role="img" aria-label="Moddather · KIA">
      <span className="font-display text-[26px] font-bold leading-none tracking-wide text-primary">Moddather</span>
      <span className="h-7 w-px bg-primary/35" />
      <img src={kiaLogo.url} alt="" className="h-[26px] w-auto" draggable={false} />
    </div>
  );
}
