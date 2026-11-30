import kiaLogo from "@/assets/kia_logo.png.asset.json";

/** Owner's name in KIA-style silver lettering, with the owner-supplied KIA logo beside it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div dir="ltr" className={`flex items-center gap-3 ${className ?? ""}`} role="img" aria-label="Moddather · KIA">
      <span className="kia-silver inline-block -skew-x-12 font-brand text-[19px] uppercase leading-none tracking-[0.12em]">
        Moddather
      </span>
      <span className="h-7 w-px bg-white/30" />
      <img src={kiaLogo.url} alt="" className="h-[26px] w-auto" draggable={false} />
    </div>
  );
}
