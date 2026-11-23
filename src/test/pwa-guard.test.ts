import { describe, expect, it } from "vitest";
import { shouldRegisterSW } from "@/lib/pwa/sw-guard";

const base = { prod: true, hostname: "arabic-road-companion.lovable.app", search: "", inIframe: false };

describe("service worker registration guard", () => {
  it("registers on the published app", () => {
    expect(shouldRegisterSW(base)).toBe(true);
  });
  it("never registers in development", () => {
    expect(shouldRegisterSW({ ...base, prod: false })).toBe(false);
  });
  it("never registers in the Lovable preview", () => {
    expect(
      shouldRegisterSW({ ...base, hostname: "id-preview--32c27b0f-1d8b-4847-8ee1-9430ab741b40.lovable.app" }),
    ).toBe(false);
    expect(shouldRegisterSW({ ...base, hostname: "abc.lovableproject.com" })).toBe(false);
  });
  it("never registers inside an iframe", () => {
    expect(shouldRegisterSW({ ...base, inIframe: true })).toBe(false);
  });
  it("honours the ?sw=off kill switch", () => {
    expect(shouldRegisterSW({ ...base, search: "?sw=off" })).toBe(false);
  });
});
