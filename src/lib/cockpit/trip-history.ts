import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { averageSpeed, fuelEstimate } from "./drive";
import type { SpeedSource } from "./settings-store";

export interface TripRecord {
  id: string;
  endedAt: number; // epoch ms
  distanceKm: number;
  drivingSec: number;
  avgSpeed: number;
  fuelRate: number;
  fuelPrice: number;
  fuelCost: number;
  source: SpeedSource;
}

/** Trips shorter than this are not worth saving. */
export const MIN_TRIP_KM = 0.1;
export const MAX_TRIPS = 100;

/** Build a saved trip from the live counters; returns null when the trip is too short. */
export function buildTripRecord(
  input: { distanceKm: number; drivingSec: number; fuelRate: number; fuelPrice: number; source: SpeedSource },
  endedAt: number,
): TripRecord | null {
  if (input.distanceKm < MIN_TRIP_KM) return null;
  return {
    id: `${endedAt}-${Math.round(input.distanceKm * 1000)}`,
    endedAt,
    distanceKm: input.distanceKm,
    drivingSec: input.drivingSec,
    avgSpeed: averageSpeed(input.distanceKm, input.drivingSec),
    fuelRate: input.fuelRate,
    fuelPrice: input.fuelPrice,
    fuelCost: fuelEstimate(input.distanceKm, input.fuelRate, input.fuelPrice).cost,
    source: input.source,
  };
}

export function addTrip(list: TripRecord[], trip: TripRecord): TripRecord[] {
  return [trip, ...list].slice(0, MAX_TRIPS);
}

export function tripTotals(list: TripRecord[]) {
  const distanceKm = list.reduce((a, t) => a + t.distanceKm, 0);
  const drivingSec = list.reduce((a, t) => a + t.drivingSec, 0);
  const fuelCost = list.reduce((a, t) => a + t.fuelCost, 0);
  return { count: list.length, distanceKm, drivingSec, fuelCost, avgSpeed: averageSpeed(distanceKm, drivingSec) };
}

export function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;
}

interface HistoryStore {
  trips: TripRecord[];
  save: (t: TripRecord) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useTripHistory = create<HistoryStore>()(
  persist(
    (set) => ({
      trips: [],
      save: (t) => set((s) => ({ trips: addTrip(s.trips, t) })),
      remove: (id) => set((s) => ({ trips: s.trips.filter((t) => t.id !== id) })),
      clear: () => set({ trips: [] }),
    }),
    { name: "gardenia-trip-history", storage: createJSONStorage(() => localStorage) },
  ),
);
