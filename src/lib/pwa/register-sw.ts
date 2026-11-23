import { shouldRegisterSW } from "./sw-guard";

const SW_PATH = "/sw.js";

function inIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppSW() {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.allSettled(
    regs
      .filter((r) =>
        [r.active, r.waiting, r.installing].some((w) => w?.scriptURL.endsWith(SW_PATH)),
      )
      .map((r) => r.unregister()),
  );
}

/** The only place the app-shell service worker is registered. */
export async function setupServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const allowed = shouldRegisterSW({
    prod: import.meta.env.PROD,
    hostname: window.location.hostname,
    search: window.location.search,
    inIframe: inIframe(),
  });
  if (!allowed) {
    await unregisterAppSW().catch(() => undefined);
    return;
  }
  const { registerSW } = await import("virtual:pwa-register");
  registerSW({ immediate: true });
}
