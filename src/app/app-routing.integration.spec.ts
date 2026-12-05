import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppRoutingModule } from './app-routing.module';
import { CoreModule } from './core/core.module';
import { AuthService } from './core/services/auth.service';
import { AssignmentService } from './core/services/assignment.service';
import { NotificationService } from './core/services/notification.service';
import { StorageService, STORAGE_KEYS } from './core/services/storage.service';
import { TechnicianService } from './core/services/technician.service';
import { TicketService } from './core/services/ticket.service';
import { TicketResponseService } from './core/services/ticket-response.service';
import { TechnicianAvailability } from './core/models/technician.model';
import { TicketResponseType } from './core/models/ticket-response.model';
import {
  NewTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from './core/models/ticket.model';

function requiredElement<T extends Element>(container: Element | null, selector: string): T {
  const element = container?.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Expected element matching selector: ${selector}`);
  }
  return element;
}

function selectOptionByLabel(select: HTMLSelectElement, label: string): void {
  const option = Array.from(select.options).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (!option) {
    throw new Error(`Expected select option: ${label}`);
  }

  select.value = option.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

function dispatchInput(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  element.value = value;
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

function newTicket(
  createdBy: string,
  title: string,
  status: TicketStatus,
  assignedTo?: string,
): NewTicket {
  return {
    title,
    description: `Details for ${title.toLowerCase()}.`,
    category: TicketCategory.PLUMBING,
    priority: TicketPriority.MEDIUM,
    location: 'North Wing',
    status,
    createdBy,
    ...(assignedTo ? { assignedTo } : {}),
  };
}

describe('Dashboard routing', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CoreModule, AppRoutingModule],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders admin destinations with admin-only navigation and active links', async () => {
    TestBed.inject(AuthService).login('admin@facility.com', 'admin123');
    const harness = await RouterTestingHarness.create();
    const routes = [
      ['/admin', 'Admin Dashboard', 'Dashboard'],
      ['/admin/tickets', 'All Tickets', 'All Tickets'],
      ['/admin/technicians', 'Technicians', 'Technicians'],
    ];

    for (const [route, heading, activeLink] of routes) {
      await harness.navigateByUrl(route);
      const page = harness.routeNativeElement;
      expect(page?.textContent).toContain(heading);
      expect(page?.querySelector('a.active')?.textContent).toContain(activeLink);
      expect(page?.textContent).toContain('All Tickets');
      expect(page?.textContent).toContain('Technicians');
      expect(page?.textContent).not.toContain('Raise Ticket');
      expect(page?.textContent).not.toContain('My Tickets');
    }
  });

  it('shows dynamic ticket totals on the admin dashboard', async () => {
    TestBed.inject(AuthService).login('admin@facility.com', 'admin123');
    const ticketService = TestBed.inject(TicketService);
    ticketService.createTicket(newTicket('user-1', 'Open one', TicketStatus.OPEN));
    ticketService.createTicket(newTicket('user-1', 'Open two', TicketStatus.OPEN));
    ticketService.createTicket(newTicket('user-1', 'Assigned', TicketStatus.ASSIGNED));
    ticketService.createTicket(newTicket('user-1', 'In progress', TicketStatus.IN_PROGRESS));
    ticketService.createTicket(newTicket('user-1', 'Resolved', TicketStatus.RESOLVED));
    ticketService.createTicket(newTicket('user-1', 'Closed', TicketStatus.CLOSED));

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin');
    const cards = Array.from(
      harness.routeNativeElement?.querySelectorAll('.summary-card') ?? [],
    ).map((card) => ({
      label: card.querySelector('span')?.textContent?.trim(),
      count: card.querySelector('strong')?.textContent?.trim(),
    }));

    expect(cards).toEqual([
      { label: 'Total Tickets', count: '6' },
      { label: 'Open', count: '2' },
      { label: 'Assigned', count: '1' },
      { label: 'In Progress', count: '1' },
      { label: 'Resolved', count: '1' },
    ]);
  });

  it('creates, edits, and activates technicians from the admin directory', async () => {
    TestBed.inject(AuthService).login('admin@facility.com', 'admin123');
    const technicianService = TestBed.inject(TechnicianService);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/technicians');
    let page = harness.routeNativeElement;

    requiredElement<HTMLButtonElement>(page, '.page-heading button').click();
    harness.fixture.detectChanges();
    expect(requiredElement<HTMLButtonElement>(page, 'form button[type="submit"]').disabled).toBe(
      true,
    );

    const name = requiredElement<HTMLInputElement>(page, '#technician-name');
    name.value = 'Jordan Lee';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    const phone = requiredElement<HTMLInputElement>(page, '#technician-phone');
    phone.value = '+1-202-555-0199';
    phone.dispatchEvent(new Event('input', { bubbles: true }));
    selectOptionByLabel(
      requiredElement<HTMLSelectElement>(page, '#technician-location'),
      'North Wing',
    );
    const plumbingCheckbox = requiredElement<HTMLInputElement>(
      page,
      '.category-options input[type="checkbox"]',
    );
    plumbingCheckbox.checked = true;
    plumbingCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
    harness.fixture.detectChanges();
    expect(requiredElement<HTMLButtonElement>(page, 'form button[type="submit"]').disabled).toBe(
      false,
    );
    requiredElement<HTMLButtonElement>(page, 'form button[type="submit"]').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    let technician = technicianService
      .getAllTechnicians()
      .find((item) => item.name === 'Jordan Lee');
    expect(technician?.categories).toEqual([TicketCategory.PLUMBING]);
    expect(technician?.isActive).toBe(true);

    let directoryRow = Array.from(
      page?.querySelectorAll('.directory-card table tbody tr') ?? [],
    ).find((row) => row.textContent?.includes('Jordan Lee'));
    requiredElement<HTMLButtonElement>(directoryRow ?? null, 'button').click();
    harness.fixture.detectChanges();
    const editedName = requiredElement<HTMLInputElement>(page, '#technician-name');
    editedName.value = 'Jordan Lee Updated';
    editedName.dispatchEvent(new Event('input', { bubbles: true }));
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, 'form button[type="submit"]').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    technician = technicianService
      .getAllTechnicians()
      .find((item) => item.name === 'Jordan Lee Updated');
    expect(technician).toBeTruthy();
    directoryRow = Array.from(page?.querySelectorAll('.directory-card table tbody tr') ?? []).find(
      (row) => row.textContent?.includes('Jordan Lee Updated'),
    );
    requiredElement<HTMLButtonElement>(
      directoryRow ?? null,
      '.row-actions button:nth-child(2)',
    ).click();
    harness.fixture.detectChanges();
    expect(technicianService.getTechnicianById(technician?.id ?? '')?.isActive).toBe(false);
    directoryRow = Array.from(page?.querySelectorAll('.directory-card table tbody tr') ?? []).find(
      (row) => row.textContent?.includes('Jordan Lee Updated'),
    );
    expect(directoryRow?.textContent).toContain('Inactive');
  });

  it('matches and assigns an available technician, records side effects, and exposes history to users', async () => {
    const authService = TestBed.inject(AuthService);
    authService.login('user@facility.com', 'user123');
    const technicianService = TestBed.inject(TechnicianService);
    const ticketService = TestBed.inject(TicketService);
    const busyTechnician = technicianService.createTechnician({
      name: 'Busy Plumber',
      phone: '+1-202-555-0171',
      categories: [TicketCategory.PLUMBING],
      location: 'South Tower',
      availability: TechnicianAvailability.BUSY,
      isActive: true,
    });
    const unavailableTechnician = technicianService.createTechnician({
      name: 'Unavailable Plumber',
      phone: '+1-202-555-0172',
      categories: [TicketCategory.PLUMBING],
      location: 'Main Building',
      availability: TechnicianAvailability.UNAVAILABLE,
      isActive: true,
    });
    const inactiveTechnician = technicianService.createTechnician({
      name: 'Inactive Plumber',
      phone: '+1-202-555-0173',
      categories: [TicketCategory.PLUMBING],
      location: 'East Wing',
      availability: TechnicianAvailability.AVAILABLE,
      isActive: false,
    });
    const ticket = ticketService.createTicket(
      newTicket('user-1', 'North Wing plumbing issue', TicketStatus.OPEN),
    );
    authService.logout();
    authService.login('admin@facility.com', 'admin123');

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/tickets');
    let page = harness.routeNativeElement;
    requiredElement<HTMLButtonElement>(
      page,
      '.kanban-column[data-status="OPEN"] .ticket-card',
    ).click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.assignment-control button').click();
    harness.fixture.detectChanges();

    const matches = Array.from(page?.querySelectorAll('.match-card') ?? []);
    expect(matches.length).toBe(2);
    expect(matches[0]?.textContent).toContain('Morgan Ellis');
    expect(matches[0]?.textContent).toContain('Nearest match');
    expect(matches[1]?.textContent).toContain('Jamie Patel');
    const visibleMatchText = matches.map((match) => match.textContent).join(' ');
    expect(visibleMatchText).not.toContain(busyTechnician.name);
    expect(visibleMatchText).not.toContain(unavailableTechnician.name);
    expect(visibleMatchText).not.toContain(inactiveTechnician.name);

    requiredElement<HTMLButtonElement>(page, '.match-card:nth-child(2)').click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.panel-actions .primary-button').click();
    harness.fixture.detectChanges();
    expect(page?.querySelector('[role="dialog"]')?.textContent).toContain(ticket.title);
    expect(page?.querySelector('[role="dialog"]')?.textContent).toContain('Jamie Patel');
    const confirmButton = requiredElement<HTMLButtonElement>(
      page,
      '.dialog-actions .primary-button',
    );
    confirmButton.click();
    confirmButton.click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const updatedTicket = ticketService.getTicketById(ticket.id);
    expect(updatedTicket?.assignedTo).toBe('tech-demo-005');
    expect(updatedTicket?.status).toBe(TicketStatus.ASSIGNED);
    expect(technicianService.getTechnicianById('tech-demo-005')?.availability).toBe(
      TechnicianAvailability.BUSY,
    );
    const assignments = TestBed.inject(AssignmentService).getAssignmentsByTicketId(ticket.id);
    expect(assignments).toHaveLength(1);
    expect(assignments[0]?.assignedBy).toBe('admin-1');
    const notifications = TestBed.inject(NotificationService).getNotificationsByTicketId(ticket.id);
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.channel).toBe('WHATSAPP');
    expect(notifications[0]?.status).toBe('PENDING');
    expect(notifications[0]?.message).toContain('Description:');
    expect(notifications[0]?.message).toContain('Please review the request');

    await harness.navigateByUrl('/admin/technicians');
    page = harness.routeNativeElement;
    expect(page?.textContent).toContain(assignments[0]?.id);
    expect(page?.textContent).toContain('Jamie Patel');
    expect(page?.textContent).toContain('admin-1');

    authService.logout();
    authService.login('user@facility.com', 'user123');
    await harness.navigateByUrl(`/user/tickets/${ticket.id}`);
    page = harness.routeNativeElement;
    expect(page?.textContent).toContain('Assigned');
    expect(page?.textContent).toContain('Jamie Patel');
    expect(TestBed.inject(AssignmentService).getAssignmentsByTicketId(ticket.id)).toHaveLength(1);
  });

  it('shows a clear empty state when no technician is available for a ticket category', async () => {
    TestBed.inject(AuthService).login('admin@facility.com', 'admin123');
    const technicianService = TestBed.inject(TechnicianService);
    for (const technician of technicianService
      .getAllTechnicians()
      .filter((item) => item.categories.includes(TicketCategory.MECHANICAL))) {
      technicianService.updateTechnician({
        ...technician,
        availability: TechnicianAvailability.UNAVAILABLE,
      });
    }

    const ticketService = TestBed.inject(TicketService);
    const ticket = ticketService.createTicket({
      ...newTicket('user-1', 'Mechanical inspection', TicketStatus.OPEN),
      category: TicketCategory.MECHANICAL,
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/tickets');
    const page = harness.routeNativeElement;
    requiredElement<HTMLButtonElement>(
      page,
      '.kanban-column[data-status="OPEN"] .ticket-card',
    ).click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.assignment-control button').click();
    harness.fixture.detectChanges();

    expect(page?.querySelector('.empty-matches')?.textContent).toContain(
      'No active, available technicians match the MECHANICAL category.',
    );
    expect(
      requiredElement<HTMLButtonElement>(page, '.panel-actions .primary-button').disabled,
    ).toBe(true);
    expect(ticketService.getTicketById(ticket.id)?.assignedTo).toBeUndefined();
  });

  it('simulates work start and completion, reviews notes, and closes the resolved ticket', async () => {
    const authService = TestBed.inject(AuthService);
    authService.login('user@facility.com', 'user123');
    const ticketService = TestBed.inject(TicketService);
    const technicianService = TestBed.inject(TechnicianService);
    const ticket = ticketService.createTicket(
      newTicket('user-1', 'Leaking pipe in North Wing', TicketStatus.OPEN),
    );
    authService.logout();
    authService.login('admin@facility.com', 'admin123');

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/tickets');
    let page = harness.routeNativeElement;
    requiredElement<HTMLButtonElement>(
      page,
      '.kanban-column[data-status="OPEN"] .ticket-card',
    ).click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.assignment-control button').click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.match-card').click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.panel-actions .primary-button').click();
    harness.fixture.detectChanges();
    expect(page?.querySelector('[role="dialog"]')?.textContent).toContain(ticket.title);
    requiredElement<HTMLButtonElement>(page, '.dialog-actions .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const assignmentNotification = TestBed.inject(NotificationService).getNotificationsByTicketId(
      ticket.id,
    )[0];
    expect(assignmentNotification?.message).toContain('Hello Morgan Ellis');
    expect(assignmentNotification?.message).toContain(`Ticket ID: ${ticket.id}`);
    expect(assignmentNotification?.message).toContain(`Issue: ${ticket.title}`);
    expect(assignmentNotification?.message).toContain(`Description: ${ticket.description}`);
    expect(page?.textContent).toContain('DEMO outgoing WhatsApp notification');

    requiredElement<HTMLButtonElement>(page, '#simulate-start-work').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(ticketService.getTicketById(ticket.id)?.status).toBe(TicketStatus.IN_PROGRESS);
    expect(technicianService.getTechnicianById('tech-demo-001')?.availability).toBe(
      TechnicianAvailability.BUSY,
    );
    expect(page?.textContent).toContain('I have reached the assigned location and started working');

    dispatchInput(
      requiredElement<HTMLTextAreaElement>(page, '#completion-notes'),
      'Replaced the damaged pipe joint and checked for leaks.',
    );
    requiredElement<HTMLButtonElement>(page, '#simulate-work-completed').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    const resolvedTicket = ticketService.getTicketById(ticket.id);
    expect(resolvedTicket?.status).toBe(TicketStatus.RESOLVED);
    expect(resolvedTicket?.resolvedAt).toBeTruthy();
    expect(technicianService.getTechnicianById('tech-demo-001')?.availability).toBe(
      TechnicianAvailability.AVAILABLE,
    );
    expect(page?.textContent).toContain('Replaced the damaged pipe joint and checked for leaks.');
    expect(
      TestBed.inject(TicketResponseService)
        .getResponsesByTicketId(ticket.id)
        .map((response) => response.type),
    ).toEqual([TicketResponseType.IN_PROGRESS, TicketResponseType.COMPLETED]);

    requiredElement<HTMLButtonElement>(page, '.close-ticket-button').click();
    harness.fixture.detectChanges();
    expect(page?.querySelector('[role="dialog"]')?.textContent).toContain(
      'Replaced the damaged pipe joint and checked for leaks.',
    );
    requiredElement<HTMLButtonElement>(page, '.closure-actions .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    const closedTicket = ticketService.getTicketById(ticket.id);
    expect(closedTicket?.status).toBe(TicketStatus.CLOSED);
    expect(closedTicket?.closedAt).toBeTruthy();
    expect(technicianService.getTechnicianById('tech-demo-001')?.availability).toBe(
      TechnicianAvailability.AVAILABLE,
    );
    expect(new TicketService(TestBed.inject(StorageService)).getTicketById(ticket.id)?.status).toBe(
      TicketStatus.CLOSED,
    );
  });

  it('records unable-to-complete reasons and preserves response and assignment history during reassignment', async () => {
    const authService = TestBed.inject(AuthService);
    authService.login('admin@facility.com', 'admin123');
    const technicianService = TestBed.inject(TechnicianService);
    const ticketService = TestBed.inject(TicketService);
    const assignmentService = TestBed.inject(AssignmentService);
    const notificationService = TestBed.inject(NotificationService);
    const previousTechnician = technicianService.getTechnicianById('tech-demo-001');
    if (!previousTechnician) {
      throw new Error('Expected the seeded plumber.');
    }

    const ticket = ticketService.createTicket(
      newTicket(
        'user-1',
        'Repair requiring spare parts',
        TicketStatus.ASSIGNED,
        previousTechnician.id,
      ),
    );
    assignmentService.createAssignment({
      ticketId: ticket.id,
      technicianId: previousTechnician.id,
      assignedBy: 'admin-1',
    });
    notificationService.createAssignmentNotification(ticket, previousTechnician);
    technicianService.updateTechnician({
      ...previousTechnician,
      availability: TechnicianAvailability.BUSY,
    });

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/tickets');
    let page = harness.routeNativeElement;
    requiredElement<HTMLButtonElement>(
      page,
      '.kanban-column[data-status="ASSIGNED"] .ticket-card',
    ).click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '#simulate-start-work').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, 'button.secondary-button').click();
    harness.fixture.detectChanges();
    selectOptionByLabel(
      requiredElement<HTMLSelectElement>(page, '#unable-reason'),
      'Required spare parts are unavailable.',
    );
    requiredElement<HTMLButtonElement>(page, '#simulate-unable-to-complete').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(ticketService.getTicketById(ticket.id)?.status).toBe(TicketStatus.ON_HOLD);
    expect(technicianService.getTechnicianById(previousTechnician.id)?.availability).toBe(
      TechnicianAvailability.AVAILABLE,
    );
    expect(page?.textContent).toContain('Required spare parts are unavailable.');
    expect(page?.querySelector('#simulate-start-work, #simulate-work-completed')).toBeNull();
    expect(page?.querySelector('.assignment-control button')?.textContent).toContain(
      'Reassign technician',
    );

    requiredElement<HTMLButtonElement>(page, '.assignment-control button').click();
    harness.fixture.detectChanges();
    const matches = Array.from(page?.querySelectorAll('.match-card') ?? []);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.textContent).toContain('Jamie Patel');
    expect(matches[0]?.textContent).not.toContain('Morgan Ellis');
    requiredElement<HTMLButtonElement>(page, '.match-card').click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.panel-actions .primary-button').click();
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.dialog-actions .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(ticketService.getTicketById(ticket.id)?.assignedTo).toBe('tech-demo-005');
    expect(ticketService.getTicketById(ticket.id)?.status).toBe(TicketStatus.ASSIGNED);
    expect(technicianService.getTechnicianById(previousTechnician.id)?.availability).toBe(
      TechnicianAvailability.AVAILABLE,
    );
    expect(technicianService.getTechnicianById('tech-demo-005')?.availability).toBe(
      TechnicianAvailability.BUSY,
    );
    expect(assignmentService.getAssignmentsByTicketId(ticket.id)).toHaveLength(2);
    expect(notificationService.getNotificationsByTicketId(ticket.id)).toHaveLength(2);
    expect(page?.textContent).toContain('Required spare parts are unavailable.');
  });

  it('updates portal views from TicketService emissions and simulated cross-tab storage events', async () => {
    const authService = TestBed.inject(AuthService);
    authService.login('admin@facility.com', 'admin123');
    const ticketService = TestBed.inject(TicketService);
    const ngZone = TestBed.inject(NgZone);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/tickets');
    const ticket = ngZone.run(() =>
      ticketService.createTicket(newTicket('user-1', 'Live ticket update', TicketStatus.OPEN)),
    );
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(ticket.title);

    authService.logout();
    authService.login('user@facility.com', 'user123');
    await harness.navigateByUrl(`/user/tickets/${ticket.id}`);
    let page = harness.routeNativeElement;
    expect(page?.textContent).toContain('Open');
    ngZone.run(() => {
      ticketService.updateTicketStatus(ticket.id, TicketStatus.ASSIGNED);
      ticketService.updateTicketStatus(ticket.id, TicketStatus.IN_PROGRESS);
    });
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(page?.textContent).toContain('In Progress');

    const currentTicket = ticketService.getTicketById(ticket.id);
    if (!currentTicket) {
      throw new Error('Expected the ticket to remain in the shared store.');
    }
    const externallyUpdated = {
      ...currentTicket,
      status: TicketStatus.RESOLVED,
      resolvedAt: new Date().toISOString(),
    };
    TestBed.inject(StorageService).setItem(STORAGE_KEYS.tickets, [externallyUpdated]);
    ngZone.run(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.tickets }));
    });
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    page = harness.routeNativeElement;
    expect(page?.textContent).toContain('Resolved');
  });

  it('groups admin tickets, applies valid management changes, and keeps closed tickets separate', async () => {
    const authService = TestBed.inject(AuthService);
    authService.login('user@facility.com', 'user123');
    const ticketService = TestBed.inject(TicketService);
    const openTicket = ticketService.createTicket(
      newTicket('user-1', 'Leaking tap', TicketStatus.OPEN),
    );
    const assignedTicket = ticketService.createTicket(
      newTicket('user-1', 'Assigned repair', TicketStatus.ASSIGNED, 'tech-demo-001'),
    );
    const closedTicket = ticketService.createTicket(
      newTicket('user-1', 'Completed repair', TicketStatus.CLOSED),
    );
    authService.logout();
    authService.login('admin@facility.com', 'admin123');

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/tickets');
    let page = harness.routeNativeElement;
    expect(page?.querySelector('.kanban-column[data-status="OPEN"]')?.textContent).toContain(
      openTicket.title,
    );
    expect(page?.querySelector('.kanban-column[data-status="ASSIGNED"]')?.textContent).toContain(
      assignedTicket.title,
    );
    expect(page?.querySelector('.kanban-column[data-status="CLOSED"]')).toBeNull();
    expect(page?.textContent).not.toContain(closedTicket.title);

    const assignedCard = requiredElement<HTMLButtonElement>(
      page,
      '.kanban-column[data-status="ASSIGNED"] .ticket-card',
    );
    assignedCard.click();
    harness.fixture.detectChanges();
    expect(page?.textContent).toContain('Morgan Ellis');

    const openCard = requiredElement<HTMLButtonElement>(
      page,
      '.kanban-column[data-status="OPEN"] .ticket-card',
    );
    openCard.click();
    harness.fixture.detectChanges();
    expect(page?.querySelectorAll('#ticket-next-status option').length).toBe(1);
    expect(page?.querySelector('#ticket-next-status')?.textContent).toContain('Assigned');
    expect(page?.querySelector('#ticket-next-status')?.textContent).not.toContain('Resolved');

    selectOptionByLabel(requiredElement<HTMLSelectElement>(page, '#ticket-priority'), 'High');
    harness.fixture.detectChanges();
    requiredElement<HTMLButtonElement>(page, '.admin-controls .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(ticketService.getTicketById(openTicket.id)?.priority).toBe(TicketPriority.HIGH);

    selectOptionByLabel(
      requiredElement<HTMLSelectElement>(page, '#ticket-next-status'),
      'Assigned',
    );
    requiredElement<HTMLButtonElement>(page, '.control-group:nth-child(2) .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(ticketService.getTicketById(openTicket.id)?.status).toBe(TicketStatus.ASSIGNED);

    selectOptionByLabel(
      requiredElement<HTMLSelectElement>(page, '#ticket-next-status'),
      'In Progress',
    );
    requiredElement<HTMLButtonElement>(page, '.control-group:nth-child(2) .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(page?.querySelector('#ticket-next-status')?.textContent).toContain('On Hold');
    expect(page?.querySelector('#ticket-next-status')?.textContent).toContain('Resolved');

    selectOptionByLabel(
      requiredElement<HTMLSelectElement>(page, '#ticket-next-status'),
      'Resolved',
    );
    requiredElement<HTMLButtonElement>(page, '.control-group:nth-child(2) .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(page?.querySelector('#ticket-next-status')).toBeNull();
    requiredElement<HTMLButtonElement>(page, '.close-ticket-button').click();
    harness.fixture.detectChanges();
    expect(page?.querySelector('[role="dialog"]')?.textContent).toContain('Confirm ticket closure');
    requiredElement<HTMLButtonElement>(page, '.closure-actions .primary-button').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(ticketService.getTicketById(openTicket.id)?.status).toBe(TicketStatus.CLOSED);
    expect(ticketService.getTicketById(openTicket.id)?.priority).toBe(TicketPriority.HIGH);
    expect(page?.querySelector('#ticket-next-status')).toBeNull();
    requiredElement<HTMLButtonElement>(page, '.closed-toggle').click();
    harness.fixture.detectChanges();
    const closedCardText = Array.from(page?.querySelectorAll('.closed-ticket-card') ?? [])
      .map((card) => card.textContent)
      .join(' ');
    expect(closedCardText).toContain(openTicket.title);
    expect(closedCardText).toContain(closedTicket.title);

    const refreshedTicketService = new TicketService(TestBed.inject(StorageService));
    expect(refreshedTicketService.getTicketById(openTicket.id)?.status).toBe(TicketStatus.CLOSED);

    authService.logout();
    authService.login('user@facility.com', 'user123');
    await harness.navigateByUrl('/user/tickets');
    page = harness.routeNativeElement;
    expect(page?.textContent).toContain(openTicket.title);
    expect(page?.textContent).toContain('Closed');
    expect(page?.querySelector('.tickets-card select, .tickets-card button')).toBeNull();
  });

  it('renders user destinations with user-only navigation and active links', async () => {
    TestBed.inject(AuthService).login('user@facility.com', 'user123');
    const harness = await RouterTestingHarness.create();
    const routes = [
      ['/user', 'User Dashboard', 'Dashboard'],
      ['/user/create-ticket', 'Raise Ticket', 'Raise Ticket'],
      ['/user/tickets', 'My Tickets', 'My Tickets'],
    ];

    for (const [route, heading, activeLink] of routes) {
      await harness.navigateByUrl(route);
      const page = harness.routeNativeElement;
      expect(page?.textContent).toContain(heading);
      expect(page?.querySelector('a.active')?.textContent).toContain(activeLink);
      expect(page?.textContent).toContain('Raise Ticket');
      expect(page?.textContent).toContain('My Tickets');
      expect(page?.textContent).not.toContain('All Tickets');
      expect(page?.textContent).not.toContain('Technicians');
    }
  });

  it('logs out and navigates to the public login route', async () => {
    TestBed.inject(AuthService).login('user@facility.com', 'user123');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/user');

    const logoutButton = harness.routeNativeElement?.querySelector('app-header button');
    expect(logoutButton).toBeTruthy();
    logoutButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await harness.fixture.whenStable();

    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('validates and creates a ticket for the signed-in user', async () => {
    const authService = TestBed.inject(AuthService);
    authService.login('user@facility.com', 'user123');
    const ticketService = TestBed.inject(TicketService);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/user/create-ticket');
    let page = harness.routeNativeElement;

    const form = requiredElement<HTMLFormElement>(page, 'form');
    const submitButton = requiredElement<HTMLButtonElement>(page, 'button[type="submit"]');
    expect(submitButton.disabled).toBe(true);
    expect(page?.querySelector('#priority')).toBeNull();
    expect(page?.querySelector('#status')).toBeNull();

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.fixture.detectChanges();
    expect(page?.textContent).toContain('Issue title is required.');

    const title = requiredElement<HTMLInputElement>(page, '#title');
    title.value = 'Tap';
    title.dispatchEvent(new Event('input', { bubbles: true }));

    const description = requiredElement<HTMLTextAreaElement>(page, '#description');
    description.value = 'The tap is leaking near the entrance.';
    description.dispatchEvent(new Event('input', { bubbles: true }));

    selectOptionByLabel(requiredElement<HTMLSelectElement>(page, '#category'), 'Plumbing');
    const location = requiredElement<HTMLInputElement>(page, '#location');
    location.value = 'North Wing';
    location.dispatchEvent(new Event('input', { bubbles: true }));
    harness.fixture.detectChanges();
    expect(requiredElement<HTMLButtonElement>(page, 'button[type="submit"]').disabled).toBe(true);

    title.value = 'Leaking tap';
    title.dispatchEvent(new Event('input', { bubbles: true }));
    harness.fixture.detectChanges();
    expect(requiredElement<HTMLButtonElement>(page, 'button[type="submit"]').disabled).toBe(false);
    requiredElement<HTMLButtonElement>(page, 'button[type="submit"]').click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    page = harness.routeNativeElement;

    const [createdTicket] = ticketService.getAllTickets();
    expect(createdTicket?.title).toBe('Leaking tap');
    expect(createdTicket?.createdBy).toBe('user-1');
    expect(createdTicket?.status).toBe(TicketStatus.OPEN);
    expect(createdTicket?.priority).toBe(TicketPriority.MEDIUM);
    expect(createdTicket?.assignedTo).toBeUndefined();
    expect(createdTicket?.createdAt).toBe(createdTicket?.updatedAt);
    expect(page?.textContent).toContain('was created successfully');

    if (!createdTicket) {
      throw new Error('Expected the submitted ticket to be persisted.');
    }

    const refreshedTicketService = new TicketService(TestBed.inject(StorageService));
    expect(refreshedTicketService.getTicketById(createdTicket.id)).toEqual(createdTicket);

    authService.logout();
    authService.login('admin@facility.com', 'admin123');
    expect(ticketService.getTicketById(createdTicket.id)).toEqual(createdTicket);
  });

  it('shows only the current user’s tickets without administrative controls', async () => {
    TestBed.inject(AuthService).login('user@facility.com', 'user123');
    const ticketService = TestBed.inject(TicketService);
    ticketService.createTicket(newTicket('user-1', 'My open request', TicketStatus.OPEN));
    ticketService.createTicket(newTicket('user-1', 'My resolved request', TicketStatus.RESOLVED));
    ticketService.createTicket(
      newTicket('another-user', 'Someone else’s request', TicketStatus.RESOLVED),
    );

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/user/tickets');
    let page = harness.routeNativeElement;
    expect(page?.textContent).toContain('My open request');
    expect(page?.textContent).toContain('My resolved request');
    expect(page?.textContent).not.toContain('Someone else’s request');
    expect(page?.querySelector('.tickets-card select, .tickets-card button')).toBeNull();
    expect(page?.textContent).not.toContain('Priority');
    expect(page?.textContent).not.toContain('Assignment');
  });

  it('shows data-driven user dashboard summaries and recent tickets', async () => {
    TestBed.inject(AuthService).login('user@facility.com', 'user123');
    const ticketService = TestBed.inject(TicketService);
    ticketService.createTicket(newTicket('user-1', 'Open item', TicketStatus.OPEN));
    ticketService.createTicket(newTicket('user-1', 'Work in progress', TicketStatus.IN_PROGRESS));
    ticketService.createTicket(newTicket('user-1', 'Resolved item', TicketStatus.RESOLVED));
    ticketService.createTicket(newTicket('other-user', 'Other user item', TicketStatus.OPEN));

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/user');
    const page = harness.routeNativeElement;
    const summaryCards = Array.from(page?.querySelectorAll('.summary-card') ?? []).map((card) => ({
      label: card.querySelector('span')?.textContent?.trim(),
      count: card.querySelector('strong')?.textContent?.trim(),
    }));

    expect(summaryCards).toEqual([
      { label: 'Total Tickets', count: '3' },
      { label: 'Open Tickets', count: '1' },
      { label: 'In Progress Tickets', count: '1' },
      { label: 'Resolved Tickets', count: '1' },
    ]);
    expect(page?.textContent).toContain('Open item');
    expect(page?.textContent).not.toContain('Other user item');
  });

  it('shows ticket details and assigned technician while keeping the ticket read-only', async () => {
    TestBed.inject(AuthService).login('user@facility.com', 'user123');
    TestBed.inject(TechnicianService);
    const ticketService = TestBed.inject(TicketService);
    const ticket = ticketService.createTicket(
      newTicket('user-1', 'Assigned plumbing issue', TicketStatus.ASSIGNED, 'tech-demo-001'),
    );
    const otherTicket = ticketService.createTicket(
      newTicket('another-user', 'Private ticket', TicketStatus.OPEN),
    );

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/user/tickets/${ticket.id}`);
    let page = harness.routeNativeElement;

    expect(page?.textContent).toContain('Assigned plumbing issue');
    expect(page?.textContent).toContain('Details for assigned plumbing issue.');
    expect(page?.textContent).toContain('Morgan Ellis');
    expect(page?.textContent).not.toContain('Priority');
    expect(page?.querySelector('select')).toBeNull();
    expect(
      page?.querySelector('.details-card button, .details-card select, .details-card input'),
    ).toBeNull();

    await harness.navigateByUrl(`/user/tickets/${otherTicket.id}`);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    page = harness.routeNativeElement;
    expect(TestBed.inject(Router).url).toBe(`/user/tickets/${otherTicket.id}`);
    expect(page?.textContent).toContain('Ticket not found');
    expect(page?.textContent).not.toContain('Private ticket');
  });
});
