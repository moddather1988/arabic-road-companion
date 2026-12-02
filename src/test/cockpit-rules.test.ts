import { describe, expect, it } from "vitest";
import { averageSpeed, fuelEstimate, speedToAngle, stepDemo } from "@/lib/cockpit/drive";
import { nextPrayer, prayerTimesFor } from "@/lib/cockpit/prayer";
import { addDockItem, DEFAULT_DOCK, MAX_DOCK, moveItem, resolveTheme, type DockId } from "@/lib/cockpit/settings-store";

const GIZA = { lat: 30.0131, lng: 31.2089 };

describe("speedometer scale 0–260 km/h", () => {
  it("maps 0 to the start of the dial and 260 to the end", () => {
    expect(speedToAngle(0)).toBe(-135);
    expect(speedToAngle(260)).toBe(135);
  });
  it("clamps speeds above 260", () => {
    expect(speedToAngle(320)).toBe(135);
  });
});

describe("demo speed simulation", () => {
  it("never jumps more than the acceleration limit per step", () => {
    const next = stepDemo({ speed: 50, target: 140, holdLeft: 10, heading: 0 }, 1, () => 0.5);
    expect(next.speed).toBe(56);
  });
});

describe("trip estimates", () => {
  it("estimates fuel cost from distance, assumed rate and price", () => {
    const f = fuelEstimate(100, 7.5, 20);
    expect(f.litres).toBe(7.5);
    expect(f.cost).toBe(150);
  });
  it("computes average speed from distance and time", () => {
    expect(averageSpeed(60, 3600)).toBe(60);
  });
});

describe("prayer times", () => {
  it("lists the five prayers in order", () => {
    const list = prayerTimesFor(GIZA.lat, GIZA.lng, new Date(2026, 10, 18, 12));
    expect(list.map((p) => p.key)).toEqual(["fajr", "dhuhr", "asr", "maghrib", "isha"]);
  });
  it("rolls over to tomorrow's Fajr after Isha", () => {
    const late = new Date(2026, 10, 18, 23, 50);
    const next = nextPrayer(GIZA.lat, GIZA.lng, late);
    expect(next.key).toBe("fajr");
    expect(next.time.getDate()).toBe(19);
  });
});

describe("settings", () => {
  it("does not add an app twice", () => {
    expect(addDockItem(DEFAULT_DOCK, "radio")).toEqual(DEFAULT_DOCK);
    const once = addDockItem(DEFAULT_DOCK, "camera");
    expect(once.filter((id) => id === "camera")).toHaveLength(1);
    expect(addDockItem(once, "camera")).toEqual(once);
  });
  it("allows eight dock apps but rejects a ninth", () => {
    const seven: DockId[] = [...DEFAULT_DOCK, "camera", "weather"];
    const eight = addDockItem(seven, "home");
    expect(MAX_DOCK).toBe(8);
    expect(eight).toHaveLength(8);
    expect(eight.at(-1)).toBe("home");
    expect(addDockItem(eight, "settings")).toEqual(eight);
  });
  it("auto theme is day at noon and night at 22:00", () => {
    expect(resolveTheme("auto", new Date(2026, 10, 18, 12))).toBe("day");
    expect(resolveTheme("auto", new Date(2026, 10, 18, 22))).toBe("night");
  });
  it("reorders shortcuts", () => {
    expect(moveItem(["radio", "music", "apps"], "music", -1)).toEqual(["music", "radio", "apps"]);
    expect(moveItem(["radio", "music"], "radio", -1)).toEqual(["radio", "music"]);
  });
});

import { clampVolume, formatClock, prevAction, titleFromFilename, wrapIndex } from "@/lib/cockpit/media-rules";

describe("music playback rules", () => {
  it("'previous' restarts the song after 3 seconds, otherwise goes back one", () => {
    expect(prevAction(10, 2, 5)).toEqual({ kind: "restart" });
    expect(prevAction(2, 2, 5)).toEqual({ kind: "go", index: 1 });
  });
  it("wraps around the playlist and the station list", () => {
    expect(prevAction(0, 0, 5)).toEqual({ kind: "go", index: 4 });
    expect(wrapIndex(9, 9)).toBe(0);
  });
  it("names songs from their file name", () => {
    expect(titleFromFilename("02 - عمرو دياب.mp3")).toBe("عمرو دياب");
    expect(titleFromFilename("my_road_song.m4a")).toBe("my road song");
  });
  it("keeps volume between 0 and 100", () => {
    expect(clampVolume(140)).toBe(100);
    expect(clampVolume(-5)).toBe(0);
  });
  it("shows long tracks and live listening time with hours", () => {
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(65)).toBe("1:05");
  });
});

import { sanitizeDock as _sanitizeDock } from "@/lib/cockpit/settings-store";
describe("saved dock order", () => {
  it("restores the driver's order as saved", () => {
    expect(_sanitizeDock(["maps", "apps", "radio"])).toEqual(["maps", "apps", "radio"]);
  });
  it("drops unknown and duplicate apps and keeps Apps", () => {
    expect(_sanitizeDock(["maps", "bogus", "maps", "radio"])).toEqual(["apps", "maps", "radio"]);
  });
  it("falls back to the default when nothing valid was saved", () => {
    expect(_sanitizeDock(null)).toEqual(["radio", "music", "apps", "phone", "maps"]);
  });
});
