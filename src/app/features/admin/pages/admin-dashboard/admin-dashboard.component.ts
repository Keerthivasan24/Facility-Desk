import { ChangeDetectorRef, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TicketService } from '../../../../core/services/ticket.service';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';

@Component({
  selector: 'app-admin-dashboard',
  standalone: false,
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent {
  private tickets: Ticket[] = [];

  constructor(ticketService: TicketService, changeDetector: ChangeDetectorRef) {
    ticketService.tickets$.pipe(takeUntilDestroyed()).subscribe((tickets) => {
      this.tickets = tickets;
      changeDetector.markForCheck();
    });
  }

  get totalTickets(): number {
    return this.tickets.length;
  }

  get openTickets(): number {
    return this.countByStatus(TicketStatus.OPEN);
  }

  get assignedTickets(): number {
    return this.countByStatus(TicketStatus.ASSIGNED);
  }

  get inProgressTickets(): number {
    return this.countByStatus(TicketStatus.IN_PROGRESS);
  }

  get resolvedTickets(): number {
    return this.countByStatus(TicketStatus.RESOLVED);
  }

  private countByStatus(status: TicketStatus): number {
    return this.tickets.filter((ticket) => ticket.status === status).length;
  }
}
