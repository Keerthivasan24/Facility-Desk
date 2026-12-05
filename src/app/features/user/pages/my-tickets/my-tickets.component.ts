import { ChangeDetectorRef, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { TicketService } from '../../../../core/services/ticket.service';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';

@Component({
  selector: 'app-my-tickets',
  standalone: false,
  templateUrl: './my-tickets.component.html',
  styleUrl: './my-tickets.component.scss',
})
export class MyTicketsComponent {
  tickets: Ticket[] = [];

  constructor(
    authService: AuthService,
    ticketService: TicketService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    const user = authService.getCurrentUser();
    ticketService.tickets$.pipe(takeUntilDestroyed()).subscribe((tickets) => {
      this.tickets = user
        ? tickets
            .filter((ticket) => ticket.createdBy === user.id)
            .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        : [];
      this.changeDetector.markForCheck();
    });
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
}
