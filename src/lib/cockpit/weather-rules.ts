import type { TKey } from "./i18n";

export function weatherLabel(code: number): TKey {
  if (code === 0) return "weatherClear";
  if (code <= 3) return "weatherCloudy";
  if (code <= 48) return "weatherFog";
  if (code <= 57) return "weatherDrizzle";
  if (code <= 67 || (code >= 80 && code <= 82)) return "weatherRain";
  if (code <= 77 || code === 85 || code === 86) return "weatherSnow";
  if (code >= 95) return "weatherStorm";
  return "weather";
}