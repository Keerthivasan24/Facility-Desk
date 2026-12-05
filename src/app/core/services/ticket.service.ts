import { Injectable } from '@angular/core';
import {
  NewTicket,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  canTransitionTicketStatus,
} from '../models/ticket.model';
import { isEnumValue, isOptionalString, isRecord } from '../utils/model-guards';
import { generateUniqueId } from '../utils/id-generator';
import { STORAGE_KEYS, StorageService } from './storage.service';
import { BehaviorSubject, Observable } from 'rxjs';

const TICKET_CATEGORIES = Object.values(TicketCategory);
const TICKET_PRIORITIES = Object.values(TicketPriority);
const TICKET_STATUSES = Object.values(TicketStatus);

function isTicket(value: unknown): value is Ticket {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    typeof value['title'] === 'string' &&
    typeof value['description'] === 'string' &&
    isEnumValue(value['category'], TICKET_CATEGORIES) &&
    isEnumValue(value['priority'], TICKET_PRIORITIES) &&
    typeof value['location'] === 'string' &&
    isEnumValue(value['status'], TICKET_STATUSES) &&
    typeof value['createdBy'] === 'string' &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string' &&
    isOptionalString(value['assignedTo']) &&
    isOptionalString(value['resolvedAt']) &&
    isOptionalString(value['closedAt'])
  );
}

@Injectable()
export class TicketService {
  private readonly ticketsSubject: BehaviorSubject<Ticket[]>;
  readonly tickets$: Observable<Ticket[]>;

  private readonly handleStorageChange = (event: StorageEvent): void => {
    if (event.key === STORAGE_KEYS.tickets || event.key === null) {
      this.ticketsSubject.next(this.readTickets());
    }
  };

  constructor(private readonly storageService: StorageService) {
    this.ticketsSubject = new BehaviorSubject(this.readTickets());
    this.tickets$ = this.ticketsSubject.asObservable();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.handleStorageChange);
    }
  }

  getAllTickets(): Ticket[] {
    return this.ticketsSubject.value.map((ticket) => ({ ...ticket }));
  }

  getTicketById(id: string): Ticket | null {
    const ticket = this.ticketsSubject.value.find((item) => item.id === id);
    return ticket ? { ...ticket } : null;
  }

  createTicket(ticket: NewTicket): Ticket {
    const tickets = this.getAllTickets();
    const now = new Date().toISOString();
    const createdTicket: Ticket = {
      ...ticket,
      id: generateUniqueId(
        'ticket',
        tickets.map((item) => item.id),
      ),
      createdAt: now,
      updatedAt: now,
    };

    this.writeTickets([...tickets, createdTicket]);
    return createdTicket;
  }

  updateTicket(ticket: Ticket): Ticket {
    const tickets = this.getAllTickets();
    const index = tickets.findIndex((item) => item.id === ticket.id);
    if (index < 0) {
      throw new Error(`Ticket not found: ${ticket.id}`);
    }

    const existingTicket = tickets[index];
    if (!existingTicket) {
      throw new Error(`Ticket not found: ${ticket.id}`);
    }

    if (
      existingTicket.status !== ticket.status &&
      !canTransitionTicketStatus(existingTicket.status, ticket.status)
    ) {
      throw new Error(
        `Invalid ticket status transition: ${existingTicket.status} -> ${ticket.status}`,
      );
    }

    const updatedTicket = { ...ticket, updatedAt: new Date().toISOString() };
    tickets[index] = updatedTicket;
    this.writeTickets(tickets);
    return updatedTicket;
  }

  updateTicketStatus(id: string, status: TicketStatus): Ticket {
    const tickets = this.getAllTickets();
    const index = tickets.findIndex((ticket) => ticket.id === id);
    if (index < 0) {
      throw new Error(`Ticket not found: ${id}`);
    }

    const currentTicket = tickets[index];
    if (!currentTicket || !canTransitionTicketStatus(currentTicket.status, status)) {
      throw new Error(
        `Invalid ticket status transition: ${currentTicket?.status ?? 'unknown'} -> ${status}`,
      );
    }

    const now = new Date().toISOString();
    const updatedTicket = {
      ...currentTicket,
      status,
      updatedAt: now,
      ...(status === TicketStatus.RESOLVED ? { resolvedAt: now } : {}),
      ...(status === TicketStatus.CLOSED ? { closedAt: now } : {}),
    };
    tickets[index] = updatedTicket;
    this.writeTickets(tickets);
    return updatedTicket;
  }

  deleteTicket(id: string): void {
    const tickets = this.getAllTickets();
    const index = tickets.findIndex((ticket) => ticket.id === id);
    if (index < 0) {
      throw new Error(`Ticket not found: ${id}`);
    }

    tickets.splice(index, 1);
    this.writeTickets(tickets);
  }

  private readTickets(): Ticket[] {
    const storedTickets = this.storageService.getItem<unknown>(STORAGE_KEYS.tickets);
    return Array.isArray(storedTickets) ? storedTickets.filter(isTicket) : [];
  }

  private writeTickets(tickets: Ticket[]): void {
    this.storageService.setItem(STORAGE_KEYS.tickets, tickets);
    this.ticketsSubject.next(tickets.map((ticket) => ({ ...ticket })));
  }
}
