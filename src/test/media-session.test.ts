import { beforeEach, describe, expect, it, vi } from "vitest";

class TestAudio extends EventTarget {
  src = "";
  preload = "";
  volume = 1;
  currentTime = 0;
  duration = 30;
  playbackRate = 1;
  paused = true;
  play = vi.fn(async () => {
    this.paused = false;
    this.dispatchEvent(new Event("playing"));
  });
  pause = vi.fn(() => {
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  });
}

describe("system media commands", () => {
  beforeEach(() => vi.resetModules());

  it("repeated play commands never pause a playing song, and repeated pause commands never play it", async () => {
    const handlers = new Map<MediaSessionAction, MediaSessionActionHandler>();
    const audio = new TestAudio();
    vi.stubGlobal("Audio", function () { return audio; });
    Object.defineProperty(navigator, "mediaSession", {
      configurable: true,
      value: { setActionHandler: (action: MediaSessionAction, handler: MediaSessionActionHandler) => handlers.set(action, handler) },
    });
    const { useMusic } = await import("@/lib/cockpit/music-store");
    useMusic.setState({ tracks: [{ id: "1", title: "Device song", url: "blob:test", hue: 188, duration: 30 }] });
    useMusic.getState().playTrack(0);
    const play = handlers.get("play");
    const pause = handlers.get("pause");
    expect(play).toBeDefined();
    expect(pause).toBeDefined();
    if (!play || !pause) throw new Error("Media handlers were not registered");
    play({ action: "play" });
    play({ action: "play" });
    expect(audio.paused).toBe(false);
    expect(audio.pause).not.toHaveBeenCalled();
    pause({ action: "pause" });
    pause({ action: "pause" });
    expect(audio.paused).toBe(true);
    expect(audio.play).toHaveBeenCalledTimes(1);
    play({ action: "play" });
    expect(audio.paused).toBe(false);
    expect(audio.play).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});