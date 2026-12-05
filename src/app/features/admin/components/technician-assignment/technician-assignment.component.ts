import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AssignmentService } from '../../../../core/services/assignment.service';
import { AuthService } from '../../../../core/services/auth.service';
import { FacilityLocationService } from '../../../../core/services/facility-location.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { TechnicianService } from '../../../../core/services/technician.service';
import { TicketService } from '../../../../core/services/ticket.service';
import { Technician, TechnicianAvailability } from '../../../../core/models/technician.model';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';
import { UserRole } from '../../../../core/models/user.model';

interface TechnicianMatch {
  technician: Technician;
  distance: number | null;
}

@Component({
  selector: 'app-technician-assignment',
  standalone: false,
  templateUrl: './technician-assignment.component.html',
  styleUrl: './technician-assignment.component.scss',
})
export class TechnicianAssignmentComponent implements OnInit {
  @Input({ required: true }) ticket!: Ticket;
  @Output() assignmentCompleted = new EventEmitter<Ticket>();
  @Output() closed = new EventEmitter<void>();

  matches: TechnicianMatch[] = [];
  selectedTechnicianId: string | null = null;
  showConfirmation = false;
  isSubmitting = false;
  errorMessage = '';

  constructor(
    private readonly technicianService: TechnicianService,
    private readonly facilityLocationService: FacilityLocationService,
    private readonly ticketService: TicketService,
    private readonly assignmentService: AssignmentService,
    private readonly notificationService: NotificationService,
    private readonly authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.loadMatches();
  }

  get selectedMatch(): TechnicianMatch | null {
    return this.matches.find((match) => match.technician.id === this.selectedTechnicianId) ?? null;
  }

  get recommendedTechnicianId(): string | null {
    const nearestMatch = this.matches[0];
    return nearestMatch && nearestMatch.distance !== null ? nearestMatch.technician.id : null;
  }

  selectTechnician(match: TechnicianMatch): void {
    this.selectedTechnicianId = match.technician.id;
    this.errorMessage = '';
  }

  getDistanceLabel(distance: number | null): string {
    return distance === null ? 'Distance unavailable' : `${distance.toFixed(1)} mock units`;
  }

  reviewAssignment(): void {
    if (!this.selectedMatch) {
      return;
    }

    this.errorMessage = '';
    this.showConfirmation = true;
  }

  confirmAssignment(): void {
    if (this.isSubmitting || !this.selectedMatch) {
      return;
    }

    const ticket = this.ticketService.getTicketById(this.ticket.id);
    const currentUser = this.authService.getCurrentUser();
    if (!ticket) {
      this.errorMessage = 'This ticket is no longer available.';
      this.showConfirmation = false;
      return;
    }

    const existingAssignments = this.assignmentService.getAssignmentsByTicketId(this.ticket.id);
    const latestAssignment = existingAssignments[existingAssignments.length - 1];
    const isInitialAssignment =
      !ticket.assignedTo &&
      existingAssignments.length === 0 &&
      (ticket.status === TicketStatus.OPEN ||
        ticket.status === TicketStatus.ASSIGNED ||
        ticket.status === TicketStatus.ON_HOLD);
    const isReassignment =
      ticket.status === TicketStatus.ON_HOLD &&
      !!ticket.assignedTo &&
      latestAssignment?.technicianId === ticket.assignedTo;
    if (!isInitialAssignment && !isReassignment) {
      this.errorMessage = 'This ticket has already been assigned or is no longer open.';
      this.showConfirmation = false;
      return;
    }

    if (!currentUser || currentUser.role !== UserRole.ADMIN) {
      this.errorMessage = 'Only an authenticated admin can assign a technician.';
      this.showConfirmation = false;
      return;
    }

    const eligibleTechnician = this.technicianService
      .getAvailableTechniciansByCategory(ticket.category)
      .filter((technician) => !(isReassignment && technician.id === ticket.assignedTo))
      .find((technician) => technician.id === this.selectedTechnicianId);
    if (!eligibleTechnician) {
      this.errorMessage = 'The selected technician is no longer available. Refresh the matches.';
      this.loadMatches();
      this.showConfirmation = false;
      return;
    }

    this.isSubmitting = true;
    try {
      const updatedTicket = this.ticketService.updateTicket({
        ...ticket,
        assignedTo: eligibleTechnician.id,
        status: TicketStatus.ASSIGNED,
      });
      this.assignmentService.createAssignment({
        ticketId: ticket.id,
        technicianId: eligibleTechnician.id,
        assignedBy: currentUser.id,
      });
      if (ticket.assignedTo && ticket.assignedTo !== eligibleTechnician.id) {
        const previousTechnician = this.technicianService.getTechnicianById(ticket.assignedTo);
        if (previousTechnician) {
          this.technicianService.updateTechnician({
            ...previousTechnician,
            availability: TechnicianAvailability.AVAILABLE,
          });
        }
      }
      this.technicianService.updateTechnician({
        ...eligibleTechnician,
        availability: TechnicianAvailability.BUSY,
      });
      this.notificationService.createAssignmentNotification(updatedTicket, eligibleTechnician);

      this.showConfirmation = false;
      this.assignmentCompleted.emit(updatedTicket);
      this.closed.emit();
    } catch (error: unknown) {
      console.error('Unable to complete technician assignment.', error);
      this.errorMessage = 'Unable to save the assignment. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  closePanel(): void {
    this.closed.emit();
  }

  closeConfirmation(): void {
    this.showConfirmation = false;
  }

  private loadMatches(): void {
    const isReassignment = this.ticket.status === TicketStatus.ON_HOLD && !!this.ticket.assignedTo;
    this.matches = this.technicianService
      .getAvailableTechniciansByCategory(this.ticket.category)
      .filter((technician) => !(isReassignment && technician.id === this.ticket.assignedTo))
      .map((technician) => ({
        technician,
        distance: this.facilityLocationService.getMockDistance(
          this.ticket.location,
          technician.location,
        ),
      }))
      .sort((first, second) => {
        if (first.distance === null && second.distance !== null) {
          return 1;
        }
        if (first.distance !== null && second.distance === null) {
          return -1;
        }
        if (first.distance !== null && second.distance !== null) {
          return first.distance - second.distance;
        }
        return first.technician.name.localeCompare(second.technician.name);
      });
    this.selectedTechnicianId = null;
  }
}
