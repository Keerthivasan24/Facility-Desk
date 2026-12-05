import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';
import { UserRole } from '../../../../core/models/user.model';
import { AuthService } from '../../../../core/services/auth.service';
import { TicketService } from '../../../../core/services/ticket.service';

@Component({
  selector: 'app-ticket-closure-dialog',
  standalone: false,
  templateUrl: './ticket-closure-dialog.component.html',
  styleUrl: './ticket-closure-dialog.component.scss',
})
export class TicketClosureDialogComponent {
  @Input({ required: true }) ticket!: Ticket;
  @Input() completionNotes = 'No completion notes were provided.';
  @Output() confirmed = new EventEmitter<Ticket>();
  @Output() cancelled = new EventEmitter<void>();

  errorMessage = '';
  isSubmitting = false;

  constructor(
    private readonly ticketService: TicketService,
    private readonly authService: AuthService,
  ) {}

  confirmClose(): void {
    if (this.isSubmitting) {
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    const currentTicket = this.ticketService.getTicketById(this.ticket.id);
    if (!currentUser || currentUser.role !== UserRole.ADMIN) {
      this.errorMessage = 'Only an admin can close a ticket.';
      return;
    }
    if (!currentTicket || currentTicket.status !== TicketStatus.RESOLVED) {
      this.errorMessage = 'Only resolved tickets can be closed.';
      return;
    }

    this.isSubmitting = true;
    try {
      const closedTicket = this.ticketService.updateTicketStatus(
        currentTicket.id,
        TicketStatus.CLOSED,
      );
      this.confirmed.emit(closedTicket);
    } catch (error: unknown) {
      console.error('Unable to close ticket.', error);
      this.errorMessage = 'Unable to close this ticket. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
