/** Pure rule: may the app-shell service worker register in this context? */
export type SwContext = {
  prod: boolean;
  hostname: string;
  search: string;
  inIframe: boolean;
};

const LOVABLE_HOSTS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const DEV_LABEL = /^project--[a-z0-9-]+-dev$/;
const EDITOR_DOMAINS = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];

export function isPreviewHost(rawHostname: string): boolean {
  const host = rawHostname.toLowerCase();
  if (EDITOR_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) return true;
  if (LOVABLE_HOSTS.some((suffix) => host.endsWith(suffix))) {
    const label = host.split(".")[0] ?? "";
    if (PREVIEW_LABEL.test(label) || DEV_LABEL.test(label)) return true;
  }
  return false;
}

export function shouldRegisterSW(ctx: SwContext): boolean {
  if (!ctx.prod) return false;
  if (ctx.inIframe) return false;
  if (new URLSearchParams(ctx.search).get("sw") === "off") return false;
  if (isPreviewHost(ctx.hostname)) return false;
  return true;
}
