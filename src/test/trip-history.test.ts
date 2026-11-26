import { describe, expect, it } from "vitest";
import { addTrip, buildTripRecord, MAX_TRIPS, tripTotals } from "@/lib/cockpit/trip-history";

const base = { distanceKm: 60, drivingSec: 3600, fuelRate: 7.5, fuelPrice: 20, source: "gps" as const };

describe("trip history", () => {
  it("saves distance, duration, average speed and estimated fuel cost", () => {
    const r = buildTripRecord(base, 1000)!;
    expect(r.avgSpeed).toBe(60);
    expect(r.fuelCost).toBe(90);
    expect(r.drivingSec).toBe(3600);
  });
  it("does not save trips under 0.1 km", () => {
    expect(buildTripRecord({ ...base, distanceKm: 0.05 }, 1)).toBeNull();
  });
  it("keeps newest first and caps the list", () => {
    let list = [] as ReturnType<typeof addTrip>;
    for (let i = 0; i < MAX_TRIPS + 5; i++) list = addTrip(list, buildTripRecord(base, i)!);
    expect(list).toHaveLength(MAX_TRIPS);
    expect(list[0]?.endedAt).toBe(MAX_TRIPS + 4);
  });
  it("totals average speed from combined distance and time", () => {
    const a = buildTripRecord(base, 1)!;
    const b = buildTripRecord({ ...base, distanceKm: 40, drivingSec: 1800 }, 2)!;
    expect(tripTotals([a, b]).avgSpeed).toBe(66.66666666666667);
  });
});
