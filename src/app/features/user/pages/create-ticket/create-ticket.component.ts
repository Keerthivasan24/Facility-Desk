import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { TicketService } from '../../../../core/services/ticket.service';
import { TicketCategory, TicketPriority, TicketStatus } from '../../../../core/models/ticket.model';

@Component({
  selector: 'app-create-ticket',
  standalone: false,
  templateUrl: './create-ticket.component.html',
  styleUrl: './create-ticket.component.scss',
})
export class CreateTicketComponent {
  readonly ticketForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(5),
        Validators.maxLength(120),
      ],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(10),
        Validators.maxLength(2000),
      ],
    }),
    category: new FormControl<TicketCategory | null>(null, Validators.required),
    location: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)],
    }),
  });

  readonly categoryOptions = [
    { value: TicketCategory.PLUMBING, label: 'Plumbing' },
    { value: TicketCategory.ELECTRICAL, label: 'Electrical' },
    { value: TicketCategory.CARPENTRY, label: 'Carpentry' },
    { value: TicketCategory.MECHANICAL, label: 'Mechanical' },
    { value: TicketCategory.GENERAL, label: 'General' },
  ];

  successMessage = '';
  errorMessage = '';

  constructor(
    private readonly authService: AuthService,
    private readonly ticketService: TicketService,
  ) {}

  submit(): void {
    this.successMessage = '';
    this.errorMessage = '';
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    const user = this.authService.getCurrentUser();
    const formValue = this.ticketForm.getRawValue();
    if (!user || !formValue.category) {
      this.errorMessage = 'Your session has expired. Please sign in again.';
      return;
    }

    try {
      const ticket = this.ticketService.createTicket({
        title: formValue.title.trim(),
        description: formValue.description.trim(),
        category: formValue.category,
        priority: TicketPriority.MEDIUM,
        location: formValue.location.trim(),
        status: TicketStatus.OPEN,
        createdBy: user.id,
      });

      this.successMessage = `Ticket ${ticket.id} was created successfully.`;
      this.ticketForm.reset();
    } catch (error: unknown) {
      console.error('Unable to create ticket.', error);
      this.errorMessage = 'Unable to save your ticket. Please try again.';
    }
  }
}
