import { ChangeDetectorRef, Component } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { TechnicianService } from '../../../../core/services/technician.service';
import { TicketService } from '../../../../core/services/ticket.service';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';

@Component({
  selector: 'app-ticket-details',
  standalone: false,
  templateUrl: './ticket-details.component.html',
  styleUrl: './ticket-details.component.scss',
})
export class TicketDetailsComponent {
  ticket: Ticket | null = null;
  assignedTechnicianName: string | null = null;

  constructor(
    route: ActivatedRoute,
    router: Router,
    private readonly changeDetector: ChangeDetectorRef,
    private readonly authService: AuthService,
    private readonly ticketService: TicketService,
    private readonly technicianService: TechnicianService,
  ) {
    this.loadTicket(route.snapshot.paramMap.get('id'));
    ticketService.tickets$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.loadTicket(route.snapshot.paramMap.get('id')));
    router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.loadTicket(route.snapshot.paramMap.get('id')));
  }

  private loadTicket(ticketId: string | null): void {
    const user = this.authService.getCurrentUser();
    const requestedTicket = ticketId ? this.ticketService.getTicketById(ticketId) : null;
    this.ticket = requestedTicket?.createdBy === user?.id ? requestedTicket : null;

    const assignedTechnician = this.ticket?.assignedTo
      ? this.technicianService.getTechnicianById(this.ticket.assignedTo)
      : null;
    this.assignedTechnicianName = assignedTechnician?.name ?? null;
    this.changeDetector.markForCheck();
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
