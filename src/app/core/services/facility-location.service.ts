import { Injectable } from '@angular/core';
import { FacilityLocation } from '../models/facility-location.model';

const DEMO_FACILITY_LOCATIONS: readonly FacilityLocation[] = [
  { name: 'North Wing', x: 0, y: 0 },
  { name: 'South Tower', x: 8, y: 12 },
  { name: 'Main Building', x: 4, y: 3 },
  { name: 'West Annex', x: -6, y: 2 },
  { name: 'East Wing', x: 7, y: 2 },
  { name: 'Central Plant', x: 2, y: -6 },
];

@Injectable()
export class FacilityLocationService {
  getLocations(): readonly FacilityLocation[] {
    return DEMO_FACILITY_LOCATIONS;
  }

  getMockDistance(fromLocation: string, toLocation: string): number | null {
    const from = this.findLocation(fromLocation);
    const to = this.findLocation(toLocation);
    if (!from || !to) {
      return null;
    }

    return Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2);
  }

  private findLocation(name: string): FacilityLocation | undefined {
    const normalizedName = name.trim().toLocaleLowerCase();
    return DEMO_FACILITY_LOCATIONS.find(
      (location) => location.name.toLocaleLowerCase() === normalizedName,
    );
  }
}
