import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@/lib/cockpit/location-store";

export interface Weather {
  temp: number;
  code: number;
  isDay: boolean;
  feelsLike: number;
  humidity: number;
  wind: number;
  days: { date: string; code: number; max: number; min: number; rain: number }[];
}

/** Live weather from Open-Meteo (free, no key) for the current or default location. */
export function useWeather() {
  const lat = useLocation((s) => s.lat);
  const lng = useLocation((s) => s.lng);
  return useQuery({
    queryKey: ["weather", lat.toFixed(2), lng.toFixed(2)],
    queryFn: async ({ signal }): Promise<Weather> => {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto`;
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error("weather");
      const j = await res.json();
      return {
        temp: j.current.temperature_2m, code: j.current.weather_code, isDay: j.current.is_day === 1,
        feelsLike: j.current.apparent_temperature, humidity: j.current.relative_humidity_2m,
        wind: j.current.wind_speed_10m,
        days: j.daily.time.map((date: string, i: number) => ({ date, code: j.daily.weather_code[i], max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_probability_max[i] })),
      };
    },
    staleTime: 15 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
    retry: 1,
  });
}
