import { ChangeDetectorRef, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { TechnicianService } from '../../../../core/services/technician.service';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketResponseService } from '../../../../core/services/ticket-response.service';
import { TicketResponseType } from '../../../../core/models/ticket-response.model';
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  TICKET_STATUS_TRANSITIONS,
  canTransitionTicketStatus,
} from '../../../../core/models/ticket.model';

interface TicketBoardColumn {
  status: TicketStatus;
  label: string;
}

@Component({
  selector: 'app-all-tickets',
  standalone: false,
  templateUrl: './all-tickets.component.html',
  styleUrl: './all-tickets.component.scss',
})
export class AllTicketsComponent {
  readonly columns: TicketBoardColumn[] = [
    { status: TicketStatus.OPEN, label: 'Open' },
    { status: TicketStatus.ASSIGNED, label: 'Assigned' },
    { status: TicketStatus.IN_PROGRESS, label: 'In Progress' },
    { status: TicketStatus.ON_HOLD, label: 'On Hold' },
    { status: TicketStatus.RESOLVED, label: 'Resolved' },
  ];
  readonly priorities = Object.values(TicketPriority);
  readonly priorityControl = new FormControl<TicketPriority>(TicketPriority.MEDIUM, {
    nonNullable: true,
  });
  readonly nextStatusControl = new FormControl<TicketStatus | null>(null);
  tickets: Ticket[];
  selectedTicket: Ticket | null = null;
  assignmentPanelOpen = false;
  showClosedTickets = false;
  closeConfirmationOpen = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private readonly ticketService: TicketService,
    private readonly technicianService: TechnicianService,
    private readonly ticketResponseService: TicketResponseService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    this.tickets = this.ticketService.getAllTickets();
    this.ticketService.tickets$.pipe(takeUntilDestroyed()).subscribe((tickets) => {
      this.tickets = tickets;
      this.changeDetector.markForCheck();
      if (!this.selectedTicket) {
        return;
      }

      const currentTicket = tickets.find((ticket) => ticket.id === this.selectedTicket?.id);
      if (!currentTicket) {
        this.closeDetails();
        return;
      }

      this.selectedTicket = currentTicket;
      this.priorityControl.setValue(currentTicket.priority);
      this.nextStatusControl.setValue(TICKET_STATUS_TRANSITIONS[currentTicket.status][0] ?? null);
    });
  }

  get closedTickets(): Ticket[] {
    return this.tickets.filter((ticket) => ticket.status === TicketStatus.CLOSED);
  }

  get allowedNextStatuses(): readonly TicketStatus[] {
    if (
      !this.selectedTicket ||
      this.selectedTicket.status === TicketStatus.RESOLVED ||
      this.selectedTicket.status === TicketStatus.CLOSED
    ) {
      return [];
    }
    return TICKET_STATUS_TRANSITIONS[this.selectedTicket.status];
  }

  getTicketsForStatus(status: TicketStatus): Ticket[] {
    return this.tickets.filter((ticket) => ticket.status === status);
  }

  selectTicket(ticket: Ticket): void {
    this.selectedTicket = ticket;
    this.assignmentPanelOpen = false;
    this.priorityControl.setValue(ticket.priority);
    this.nextStatusControl.setValue(TICKET_STATUS_TRANSITIONS[ticket.status][0] ?? null);
    this.successMessage = '';
    this.errorMessage = '';
  }

  getAssignedTechnicianName(ticket: Ticket): string {
    if (!ticket.assignedTo) {
      return 'Not assigned';
    }

    return (
      this.technicianService.getTechnicianById(ticket.assignedTo)?.name ??
      'Technician details unavailable'
    );
  }

  savePriority(): void {
    if (!this.selectedTicket) {
      return;
    }

    if (!this.priorities.includes(this.priorityControl.value)) {
      this.errorMessage = 'Select a valid priority.';
      return;
    }

    if (this.priorityControl.value === this.selectedTicket.priority) {
      return;
    }

    try {
      const updatedTicket = this.ticketService.updateTicket({
        ...this.selectedTicket,
        priority: this.priorityControl.value,
      });
      this.refreshTickets(updatedTicket);
      this.successMessage = 'Priority updated.';
      this.errorMessage = '';
    } catch (error: unknown) {
      console.error('Unable to update ticket priority.', error);
      this.errorMessage = 'Unable to save the priority. Please try again.';
    }
  }

  updateStatus(): void {
    if (!this.selectedTicket || !this.nextStatusControl.value) {
      return;
    }

    const nextStatus = this.nextStatusControl.value;
    if (!canTransitionTicketStatus(this.selectedTicket.status, nextStatus)) {
      this.errorMessage = 'That status transition is not allowed.';
      return;
    }

    try {
      const updatedTicket = this.ticketService.updateTicketStatus(
        this.selectedTicket.id,
        nextStatus,
      );
      this.refreshTickets(updatedTicket);
      this.successMessage = `Status updated to ${this.getStatusLabel(nextStatus)}.`;
      this.errorMessage = '';
    } catch (error: unknown) {
      console.error('Unable to update ticket status.', error);
      this.errorMessage = 'Unable to save the status. Please try again.';
    }
  }

  getStatusLabel(status: TicketStatus): string {
    switch (status) {
      case TicketStatus.IN_PROGRESS:
        return 'In Progress';
      case TicketStatus.ON_HOLD:
        return 'On Hold';
      default:
        return `${status.charAt(0)}${status.slice(1).toLowerCase()}`;
    }
  }

  getStatusClass(status: TicketStatus): string {
    return `status-${status.toLowerCase().replace('_', '-')}`;
  }

  getPriorityClass(priority: TicketPriority): string {
    return `priority-${priority.toLowerCase()}`;
  }

  canAssignTechnician(ticket: Ticket): boolean {
    return (
      ((ticket.status === TicketStatus.OPEN || ticket.status === TicketStatus.ASSIGNED) &&
        !ticket.assignedTo) ||
      ticket.status === TicketStatus.ON_HOLD
    );
  }

  getCompletionNotes(ticketId: string): string {
    const completion = this.ticketResponseService
      .getResponsesByTicketId(ticketId)
      .find((response) => response.type === TicketResponseType.COMPLETED);
    return completion?.completionNotes?.trim() || 'No completion notes were provided.';
  }

  openCloseConfirmation(ticket: Ticket): void {
    if (ticket.status === TicketStatus.RESOLVED) {
      this.selectedTicket = ticket;
      this.closeConfirmationOpen = true;
      this.errorMessage = '';
    }
  }

  cancelCloseConfirmation(): void {
    this.closeConfirmationOpen = false;
    this.errorMessage = '';
  }

  ticketClosed(ticket: Ticket): void {
    this.closeConfirmationOpen = false;
    this.selectedTicket = ticket;
    this.successMessage = 'Ticket closed.';
    this.errorMessage = '';
  }

  closeDetails(): void {
    this.selectedTicket = null;
    this.assignmentPanelOpen = false;
    this.closeConfirmationOpen = false;
    this.successMessage = '';
    this.errorMessage = '';
  }

  private refreshTickets(updatedTicket: Ticket): void {
    this.tickets = this.ticketService.getAllTickets();
    this.selectTicket(updatedTicket);
  }

  assignmentCompleted(updatedTicket: Ticket): void {
    this.tickets = this.ticketService.getAllTickets();
    this.selectedTicket = updatedTicket;
    this.assignmentPanelOpen = false;
    this.successMessage = 'Technician assigned successfully.';
    this.errorMessage = '';
  }
}
