import { ChangeDetectorRef, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { TicketService } from '../../../../core/services/ticket.service';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';

@Component({
  selector: 'app-user-dashboard',
  standalone: false,
  templateUrl: './user-dashboard.component.html',
  styleUrl: './user-dashboard.component.scss',
})
export class UserDashboardComponent {
  recentTickets: Ticket[] = [];
  private userTickets: Ticket[] = [];
  private readonly userId: string | null;

  constructor(
    authService: AuthService,
    ticketService: TicketService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    const user = authService.getCurrentUser();
    this.userId = user?.id ?? null;
    ticketService.tickets$.pipe(takeUntilDestroyed()).subscribe((tickets) => {
      this.userTickets = this.userId
        ? tickets.filter((ticket) => ticket.createdBy === this.userId)
        : [];
      this.recentTickets = [...this.userTickets]
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, 5);
      this.changeDetector.markForCheck();
    });
  }

  get totalTickets(): number {
    return this.userTickets.length;
  }

  get openTickets(): number {
    return this.userTickets.filter((ticket) => ticket.status === TicketStatus.OPEN).length;
  }

  get inProgressTickets(): number {
    return this.userTickets.filter((ticket) => ticket.status === TicketStatus.IN_PROGRESS).length;
  }

  get resolvedTickets(): number {
    return this.userTickets.filter((ticket) => ticket.status === TicketStatus.RESOLVED).length;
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
