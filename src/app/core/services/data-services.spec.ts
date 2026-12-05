import { TestBed } from '@angular/core/testing';
import { AssignmentService } from './assignment.service';
import { NotificationService } from './notification.service';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { TechnicianService } from './technician.service';
import { TicketService } from './ticket.service';
import { TechnicianAvailability } from '../models/technician.model';
import { TicketCategory, TicketPriority, TicketStatus } from '../models/ticket.model';

describe('Core data services', () => {
  let storageService: StorageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        StorageService,
        TicketService,
        TechnicianService,
        AssignmentService,
        NotificationService,
      ],
    });
    storageService = TestBed.inject(StorageService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('creates and persists tickets shared through the same collection', () => {
    const adminTicketService = TestBed.inject(TicketService);
    const ticket = adminTicketService.createTicket({
      title: 'Leaking tap',
      description: 'The tap is leaking in the washroom.',
      category: TicketCategory.PLUMBING,
      priority: TicketPriority.MEDIUM,
      location: 'North Wing',
      status: TicketStatus.OPEN,
      createdBy: 'user-1',
    });

    expect(ticket.id).toBeTruthy();
    expect(ticket.createdAt).toBeTruthy();
    expect(ticket.updatedAt).toBe(ticket.createdAt);
    expect(adminTicketService.getTicketById(ticket.id)?.title).toBe('Leaking tap');

    expect(adminTicketService.getAllTickets()).toEqual([ticket]);

    adminTicketService.updateTicketStatus(ticket.id, TicketStatus.ASSIGNED);
    const updatedTicket = adminTicketService.updateTicketStatus(
      ticket.id,
      TicketStatus.IN_PROGRESS,
    );
    expect(updatedTicket.status).toBe(TicketStatus.IN_PROGRESS);
    expect(adminTicketService.getTicketById(ticket.id)?.status).toBe(TicketStatus.IN_PROGRESS);

    const refreshedTicketService = new TicketService(storageService);
    expect(refreshedTicketService.getTicketById(ticket.id)?.status).toBe(TicketStatus.IN_PROGRESS);

    adminTicketService.deleteTicket(ticket.id);
    expect(adminTicketService.getAllTickets()).toEqual([]);
  });

  it('rejects invalid status transitions and records resolution and closure timestamps', () => {
    const ticketService = TestBed.inject(TicketService);
    const ticket = ticketService.createTicket({
      title: 'Blocked transition test',
      description: 'Validate the supported status lifecycle.',
      category: TicketCategory.PLUMBING,
      priority: TicketPriority.MEDIUM,
      location: 'North Wing',
      status: TicketStatus.OPEN,
      createdBy: 'user-1',
    });

    expect(() => ticketService.updateTicketStatus(ticket.id, TicketStatus.IN_PROGRESS)).toThrow(
      'Invalid ticket status transition: OPEN -> IN_PROGRESS',
    );
    expect(ticketService.getTicketById(ticket.id)?.status).toBe(TicketStatus.OPEN);
    ticketService.updateTicketStatus(ticket.id, TicketStatus.ASSIGNED);
    ticketService.updateTicketStatus(ticket.id, TicketStatus.IN_PROGRESS);
    const resolved = ticketService.updateTicketStatus(ticket.id, TicketStatus.RESOLVED);
    expect(resolved.resolvedAt).toBeTruthy();

    const closed = ticketService.updateTicketStatus(ticket.id, TicketStatus.CLOSED);
    expect(closed.closedAt).toBeTruthy();
  });

  it('seeds technicians once, preserves them, and filters available skills', () => {
    const technicianService = TestBed.inject(TechnicianService);
    const initialTechnicians = technicianService.getAllTechnicians();
    expect(initialTechnicians).toHaveLength(8);
    expect(initialTechnicians.some((technician) => !technician.isActive)).toBe(true);

    const availablePlumbers = technicianService.getAvailableTechniciansByCategory(
      TicketCategory.PLUMBING,
    );
    expect(availablePlumbers.length).toBeGreaterThan(0);
    expect(
      availablePlumbers.every(
        (technician) =>
          technician.isActive &&
          technician.availability === TechnicianAvailability.AVAILABLE &&
          technician.categories.includes(TicketCategory.PLUMBING),
      ),
    ).toBe(true);

    const firstTechnician = initialTechnicians[0];
    if (!firstTechnician) {
      throw new Error('Expected seeded technicians.');
    }

    technicianService.updateTechnician({
      ...firstTechnician,
      name: 'Updated demo name',
    });

    const refreshedService = new TechnicianService(storageService);
    expect(refreshedService.getAllTechnicians()).toHaveLength(8);
    expect(refreshedService.getTechnicianById(firstTechnician.id)?.name).toBe('Updated demo name');
  });

  it('persists assignment history and pending mock notifications', () => {
    const assignmentService = TestBed.inject(AssignmentService);
    const assignment = assignmentService.createAssignment({
      ticketId: 'ticket-1',
      technicianId: 'tech-demo-001',
      assignedBy: 'admin-1',
    });
    expect(assignment.id).toBeTruthy();
    expect(assignment.assignedAt).toBeTruthy();
    expect(assignmentService.getAssignmentsByTicketId('ticket-1')).toEqual([assignment]);

    const notificationService = TestBed.inject(NotificationService);
    const notification = notificationService.createNotification({
      ticketId: 'ticket-1',
      technicianId: 'tech-demo-001',
      message: 'A new ticket has been assigned to you.',
      channel: 'SMS',
    });
    expect(notification.status).toBe('PENDING');
    expect(notification.createdAt).toBeTruthy();
    expect(notificationService.getNotificationsByTicketId('ticket-1')).toEqual([notification]);
  });

  it('handles missing, malformed, and structurally invalid stored values', () => {
    expect(storageService.getItem('missing-key')).toBeNull();

    localStorage.setItem('invalid-json', '{');
    expect(storageService.getItem('invalid-json')).toBeNull();
    expect(localStorage.getItem('invalid-json')).toBeNull();

    storageService.setItem(STORAGE_KEYS.tickets, { invalid: true });
    expect(new TicketService(storageService).getAllTickets()).toEqual([]);

    storageService.setItem(STORAGE_KEYS.technicians, { invalid: true });
    const technicianService = new TechnicianService(storageService);
    expect(technicianService.getAllTechnicians()).toEqual([]);
  });

  it('clears only requested or application storage keys', () => {
    localStorage.setItem('unrelated-data', 'keep');
    storageService.setItem(STORAGE_KEYS.tickets, []);

    storageService.clearItem(STORAGE_KEYS.tickets);

    expect(localStorage.getItem(STORAGE_KEYS.tickets)).toBeNull();
    expect(localStorage.getItem('unrelated-data')).toBe('keep');
  });
});
