import { ChangeDetectorRef, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, Validators } from '@angular/forms';
import { Technician, TechnicianAvailability } from '../../../../core/models/technician.model';
import { TicketResponse, TicketResponseType } from '../../../../core/models/ticket-response.model';
import { Ticket, TicketStatus } from '../../../../core/models/ticket.model';
import { UserRole } from '../../../../core/models/user.model';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { TechnicianService } from '../../../../core/services/technician.service';
import { TicketResponseService } from '../../../../core/services/ticket-response.service';
import { TicketService } from '../../../../core/services/ticket.service';

interface ConversationEntry {
  id: string;
  direction: 'outgoing' | 'incoming';
  actor: string;
  message: string;
  timestamp: string;
  response?: TicketResponse;
}

@Component({
  selector: 'app-ticket-response-simulator',
  standalone: false,
  templateUrl: './ticket-response-simulator.component.html',
  styleUrl: './ticket-response-simulator.component.scss',
})
export class TicketResponseSimulatorComponent implements OnChanges {
  @Input({ required: true }) ticket!: Ticket;

  readonly reasonControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly otherReasonControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly completionNotesControl = new FormControl('', { nonNullable: true });
  readonly reasonOptions = [
    'Required spare parts are unavailable.',
    'Specialist support is required.',
    'Access to the maintenance location is restricted.',
    'Additional inspection is required.',
    'Other',
  ];

  currentTicket: Ticket | null = null;
  technician: Technician | null = null;
  outgoingPreviewMessage: string | null = null;
  conversation: ConversationEntry[] = [];
  showUnableReasonForm = false;
  isSubmitting = false;
  errorMessage = '';
  resolutionMessage = '';

  constructor(
    private readonly ticketService: TicketService,
    private readonly technicianService: TechnicianService,
    private readonly notificationService: NotificationService,
    private readonly ticketResponseService: TicketResponseService,
    private readonly authService: AuthService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    this.ticketService.tickets$.pipe(takeUntilDestroyed()).subscribe(() => {
      this.refreshTicketData();
      this.changeDetector.markForCheck();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['ticket']) {
      this.refreshTicketData();
    }
  }

  get canStartWork(): boolean {
    return this.currentTicket?.status === TicketStatus.ASSIGNED;
  }

  get canRespondToWork(): boolean {
    return this.currentTicket?.status === TicketStatus.IN_PROGRESS;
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

  startWork(): void {
    this.submitResponse(TicketResponseType.IN_PROGRESS);
  }

  completeWork(): void {
    this.submitResponse(
      TicketResponseType.COMPLETED,
      undefined,
      this.completionNotesControl.value.trim() || undefined,
    );
  }

  submitUnableToComplete(): void {
    if (this.reasonControl.invalid) {
      this.reasonControl.markAsTouched();
      return;
    }

    const selectedReason = this.reasonControl.value;
    const reason =
      selectedReason === 'Other' ? this.otherReasonControl.value.trim() : selectedReason;
    if (!reason) {
      this.otherReasonControl.markAsTouched();
      return;
    }

    this.submitResponse(TicketResponseType.NOT_COMPLETED, reason);
  }

  private submitResponse(
    type: TicketResponseType,
    reason?: string,
    completionNotes?: string,
  ): void {
    if (this.isSubmitting || !this.currentTicket) {
      return;
    }

    const currentTicket = this.ticketService.getTicketById(this.currentTicket.id);
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser || currentUser.role !== UserRole.ADMIN) {
      this.errorMessage = 'Only an admin can record a simulated technician response.';
      return;
    }
    if (!currentTicket?.assignedTo) {
      this.errorMessage = 'Assign a technician before recording a response.';
      return;
    }

    const expectedCurrentStatus =
      type === TicketResponseType.IN_PROGRESS ? TicketStatus.ASSIGNED : TicketStatus.IN_PROGRESS;
    if (currentTicket.status !== expectedCurrentStatus) {
      this.errorMessage = 'This response is not valid for the ticket’s current status.';
      this.refreshTicketData();
      return;
    }

    const technician = this.technicianService.getTechnicianById(currentTicket.assignedTo);
    if (!technician) {
      this.errorMessage = 'The assigned technician could not be found.';
      return;
    }

    const responseMessage = this.getResponseMessage(type);
    const nextStatus =
      type === TicketResponseType.IN_PROGRESS
        ? TicketStatus.IN_PROGRESS
        : type === TicketResponseType.COMPLETED
          ? TicketStatus.RESOLVED
          : TicketStatus.ON_HOLD;

    this.isSubmitting = true;
    try {
      this.ticketResponseService.createResponse({
        ticketId: currentTicket.id,
        technicianId: technician.id,
        type,
        message: responseMessage,
        ...(reason ? { reason } : {}),
        ...(completionNotes ? { completionNotes } : {}),
      });
      this.ticketService.updateTicketStatus(currentTicket.id, nextStatus);
      this.technicianService.updateTechnician({
        ...technician,
        availability:
          type === TicketResponseType.IN_PROGRESS
            ? TechnicianAvailability.BUSY
            : TechnicianAvailability.AVAILABLE,
      });
      this.errorMessage = '';
      this.showUnableReasonForm = false;
      this.reasonControl.reset('');
      this.otherReasonControl.reset('');
      this.completionNotesControl.reset('');
      this.resolutionMessage =
        type === TicketResponseType.COMPLETED
          ? 'The ticket is resolved. Review the completion notes and close it when ready.'
          : '';
      this.refreshTicketData();
    } catch (error: unknown) {
      console.error('Unable to record technician response.', error);
      this.errorMessage = 'Unable to save the response. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  private getResponseMessage(type: TicketResponseType): string {
    switch (type) {
      case TicketResponseType.IN_PROGRESS:
        return 'Hello, I have received the maintenance request. I have reached the assigned location and started working on the issue.';
      case TicketResponseType.COMPLETED:
        return 'The maintenance work has been completed successfully. The reported issue has been resolved. Please verify and confirm the closure.';
      case TicketResponseType.NOT_COMPLETED:
        return "I inspected the reported issue, but I couldn't complete the maintenance work due to the reason mentioned below. Further action is required.";
    }
  }

  private refreshTicketData(): void {
    if (!this.ticket) {
      return;
    }

    this.currentTicket = this.ticketService.getTicketById(this.ticket.id);
    const assignedTo = this.currentTicket?.assignedTo;
    this.technician = assignedTo ? this.technicianService.getTechnicianById(assignedTo) : null;

    const notifications = this.notificationService
      .getNotificationsByTicketId(this.ticket.id)
      .filter((notification) => notification.channel === 'WHATSAPP');
    const outgoingNotification =
      notifications
        .filter((notification) => notification.technicianId === assignedTo)
        .sort((first, second) => second.createdAt.localeCompare(first.createdAt))[0] ?? null;
    this.outgoingPreviewMessage =
      outgoingNotification?.message ??
      (this.technician
        ? this.notificationService.buildAssignmentMessage(
            this.currentTicket ?? this.ticket,
            this.technician,
          )
        : null);

    const outgoingEntries: ConversationEntry[] = notifications.map((notification) => ({
      id: notification.id,
      direction: 'outgoing',
      actor: 'DEMO outgoing WhatsApp notification',
      message: notification.message,
      timestamp: notification.createdAt,
    }));
    if (this.technician && !outgoingNotification) {
      outgoingEntries.push({
        id: `preview-${this.ticket.id}-${this.technician.id}`,
        direction: 'outgoing',
        actor: 'DEMO outgoing WhatsApp notification preview',
        message: this.notificationService.buildAssignmentMessage(
          this.currentTicket ?? this.ticket,
          this.technician,
        ),
        timestamp: this.currentTicket?.updatedAt ?? this.ticket.updatedAt,
      });
    }

    const incomingEntries = this.ticketResponseService
      .getResponsesByTicketId(this.ticket.id)
      .map((response) => ({
        id: response.id,
        direction: 'incoming' as const,
        actor:
          this.technicianService.getTechnicianById(response.technicianId)?.name ??
          'Simulated technician',
        message: response.message,
        timestamp: response.createdAt,
        response,
      }));
    this.conversation = [...outgoingEntries, ...incomingEntries].sort((first, second) =>
      first.timestamp.localeCompare(second.timestamp),
    );
  }
}
