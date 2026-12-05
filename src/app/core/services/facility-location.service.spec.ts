import { FacilityLocationService } from './facility-location.service';

describe('FacilityLocationService', () => {
  let service: FacilityLocationService;

  beforeEach(() => {
    service = new FacilityLocationService();
  });

  it('calculates Euclidean distance using demo coordinates', () => {
    expect(service.getMockDistance('North Wing', 'Main Building')).toBe(5);
  });

  it('returns no distance when either location is unknown', () => {
    expect(service.getMockDistance('Unknown Room', 'North Wing')).toBeNull();
    expect(service.getMockDistance('North Wing', 'Unknown Room')).toBeNull();
  });

  it('matches known locations without case sensitivity or surrounding spaces', () => {
    expect(service.getMockDistance(' north wing ', 'MAIN BUILDING')).toBe(5);
  });
});
