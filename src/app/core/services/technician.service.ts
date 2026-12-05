import { Injectable } from '@angular/core';
import { NewTechnician, Technician, TechnicianAvailability } from '../models/technician.model';
import { TicketCategory } from '../models/ticket.model';
import { isEnumValue, isRecord } from '../utils/model-guards';
import { generateUniqueId } from '../utils/id-generator';
import { STORAGE_KEYS, StorageService } from './storage.service';

const TECHNICIAN_AVAILABILITIES = Object.values(TechnicianAvailability);
const TICKET_CATEGORIES = Object.values(TicketCategory);

const DEMO_TECHNICIANS: Technician[] = [
  {
    id: 'tech-demo-001',
    name: 'Morgan Ellis',
    phone: '+1-202-555-0101',
    categories: [TicketCategory.PLUMBING],
    location: 'North Wing',
    availability: TechnicianAvailability.AVAILABLE,
    isActive: true,
  },
  {
    id: 'tech-demo-002',
    name: 'Casey Rivera',
    phone: '+1-202-555-0102',
    categories: [TicketCategory.ELECTRICAL],
    location: 'South Tower',
    availability: TechnicianAvailability.BUSY,
    isActive: true,
  },
  {
    id: 'tech-demo-003',
    name: 'Taylor Kim',
    phone: '+1-202-555-0103',
    categories: [TicketCategory.CARPENTRY, TicketCategory.GENERAL],
    location: 'Main Building',
    availability: TechnicianAvailability.AVAILABLE,
    isActive: true,
  },
  {
    id: 'tech-demo-004',
    name: 'Riley Brooks',
    phone: '+1-202-555-0104',
    categories: [TicketCategory.MECHANICAL],
    location: 'West Annex',
    availability: TechnicianAvailability.UNAVAILABLE,
    isActive: true,
  },
  {
    id: 'tech-demo-005',
    name: 'Jamie Patel',
    phone: '+1-202-555-0105',
    categories: [TicketCategory.PLUMBING, TicketCategory.GENERAL],
    location: 'East Wing',
    availability: TechnicianAvailability.AVAILABLE,
    isActive: true,
  },
  {
    id: 'tech-demo-006',
    name: 'Alex Morgan',
    phone: '+1-202-555-0106',
    categories: [TicketCategory.ELECTRICAL, TicketCategory.MECHANICAL],
    location: 'Central Plant',
    availability: TechnicianAvailability.AVAILABLE,
    isActive: true,
  },
  {
    id: 'tech-demo-007',
    name: 'Quinn Davis',
    phone: '+1-202-555-0107',
    categories: [TicketCategory.GENERAL],
    location: 'North Wing',
    availability: TechnicianAvailability.BUSY,
    isActive: false,
  },
  {
    id: 'tech-demo-008',
    name: 'Sam Carter',
    phone: '+1-202-555-0108',
    categories: [TicketCategory.CARPENTRY],
    location: 'South Tower',
    availability: TechnicianAvailability.UNAVAILABLE,
    isActive: false,
  },
];

function isTechnician(value: unknown): value is Technician {
  if (!isRecord(value) || !Array.isArray(value['categories'])) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    typeof value['name'] === 'string' &&
    typeof value['phone'] === 'string' &&
    value['categories'].every((category: unknown) => isEnumValue(category, TICKET_CATEGORIES)) &&
    typeof value['location'] === 'string' &&
    isEnumValue(value['availability'], TECHNICIAN_AVAILABILITIES) &&
    typeof value['isActive'] === 'boolean'
  );
}

@Injectable()
export class TechnicianService {
  constructor(private readonly storageService: StorageService) {
    if (this.storageService.getItem<unknown>(STORAGE_KEYS.technicians) === null) {
      this.storageService.setItem(STORAGE_KEYS.technicians, DEMO_TECHNICIANS);
    }
  }

  getAllTechnicians(): Technician[] {
    return this.readTechnicians();
  }

  getTechnicianById(id: string): Technician | null {
    return this.readTechnicians().find((technician) => technician.id === id) ?? null;
  }

  createTechnician(technician: NewTechnician): Technician {
    const technicians = this.readTechnicians();
    const createdTechnician: Technician = {
      ...technician,
      id: generateUniqueId(
        'technician',
        technicians.map((item) => item.id),
      ),
    };
    this.writeTechnicians([...technicians, createdTechnician]);
    return createdTechnician;
  }

  updateTechnician(technician: Technician): Technician {
    const technicians = this.readTechnicians();
    const index = technicians.findIndex((item) => item.id === technician.id);
    if (index < 0) {
      throw new Error(`Technician not found: ${technician.id}`);
    }

    technicians[index] = technician;
    this.writeTechnicians(technicians);
    return technician;
  }

  deleteTechnician(id: string): void {
    const technicians = this.readTechnicians();
    const index = technicians.findIndex((technician) => technician.id === id);
    if (index < 0) {
      throw new Error(`Technician not found: ${id}`);
    }

    technicians.splice(index, 1);
    this.writeTechnicians(technicians);
  }

  getAvailableTechniciansByCategory(category: TicketCategory): Technician[] {
    return this.readTechnicians().filter(
      (technician) =>
        technician.isActive &&
        technician.availability === TechnicianAvailability.AVAILABLE &&
        technician.categories.includes(category),
    );
  }

  private readTechnicians(): Technician[] {
    const storedTechnicians = this.storageService.getItem<unknown>(STORAGE_KEYS.technicians);
    return Array.isArray(storedTechnicians) ? storedTechnicians.filter(isTechnician) : [];
  }

  private writeTechnicians(technicians: Technician[]): void {
    this.storageService.setItem(STORAGE_KEYS.technicians, technicians);
  }
}
