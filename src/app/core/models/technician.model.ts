import { TicketCategory } from './ticket.model';

export enum TechnicianAvailability {
  AVAILABLE = 'AVAILABLE',
  BUSY = 'BUSY',
  UNAVAILABLE = 'UNAVAILABLE',
}

export interface Technician {
  id: string;
  name: string;
  phone: string;
  categories: TicketCategory[];
  location: string;
  availability: TechnicianAvailability;
  isActive: boolean;
}

export type NewTechnician = Omit<Technician, 'id'>;
