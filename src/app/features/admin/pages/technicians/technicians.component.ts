import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Assignment } from '../../../../core/models/assignment.model';
import { FacilityLocation } from '../../../../core/models/facility-location.model';
import {
  NewTechnician,
  Technician,
  TechnicianAvailability,
} from '../../../../core/models/technician.model';
import { TicketCategory } from '../../../../core/models/ticket.model';
import { AssignmentService } from '../../../../core/services/assignment.service';
import { FacilityLocationService } from '../../../../core/services/facility-location.service';
import { TechnicianService } from '../../../../core/services/technician.service';

@Component({
  selector: 'app-technicians',
  standalone: false,
  templateUrl: './technicians.component.html',
  styleUrl: './technicians.component.scss',
})
export class TechniciansComponent {
  readonly categories = Object.values(TicketCategory);
  readonly availabilityOptions = Object.values(TechnicianAvailability);
  readonly locations: readonly FacilityLocation[];
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(40)],
    }),
    categories: new FormControl<TicketCategory[]>([], {
      nonNullable: true,
      validators: [Validators.required],
    }),
    location: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    availability: new FormControl(TechnicianAvailability.AVAILABLE, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    isActive: new FormControl(true, { nonNullable: true }),
  });
  technicians: Technician[] = [];
  assignments: Assignment[] = [];
  showForm = false;
  editingTechnicianId: string | null = null;
  successMessage = '';
  errorMessage = '';

  constructor(
    private readonly technicianService: TechnicianService,
    private readonly assignmentService: AssignmentService,
    facilityLocationService: FacilityLocationService,
  ) {
    this.locations = facilityLocationService.getLocations();
    this.refreshData();
  }

  toggleCategory(category: TicketCategory, event: Event): void {
    const checkbox = event.target;
    if (!(checkbox instanceof HTMLInputElement)) {
      return;
    }

    const selected = this.form.controls.categories.value;
    const next = checkbox.checked
      ? [...selected, category]
      : selected.filter((item) => item !== category);
    this.form.controls.categories.setValue(next);
    this.form.controls.categories.markAsTouched();
  }

  openAddForm(): void {
    this.editingTechnicianId = null;
    this.resetForm();
    this.showForm = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  editTechnician(technician: Technician): void {
    this.editingTechnicianId = technician.id;
    this.form.setValue({
      name: technician.name,
      phone: technician.phone,
      categories: [...technician.categories],
      location: technician.location,
      availability: technician.availability,
      isActive: technician.isActive,
    });
    this.showForm = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  saveTechnician(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const values = this.form.getRawValue();
    const technician: NewTechnician = {
      ...values,
      categories: [...values.categories],
    };

    try {
      if (this.editingTechnicianId) {
        this.technicianService.updateTechnician({
          ...technician,
          id: this.editingTechnicianId,
        });
        this.successMessage = 'Technician details updated.';
      } else {
        this.technicianService.createTechnician(technician);
        this.successMessage = 'Technician added.';
      }

      this.refreshData();
      this.showForm = false;
      this.editingTechnicianId = null;
      this.errorMessage = '';
      this.resetForm();
    } catch (error: unknown) {
      console.error('Unable to save technician.', error);
      this.errorMessage = 'Unable to save technician details. Please try again.';
    }
  }

  toggleActive(technician: Technician): void {
    try {
      this.technicianService.updateTechnician({
        ...technician,
        isActive: !technician.isActive,
      });
      this.refreshData();
      this.successMessage = technician.isActive
        ? `${technician.name} deactivated.`
        : `${technician.name} activated.`;
      this.errorMessage = '';
    } catch (error: unknown) {
      console.error('Unable to change technician active status.', error);
      this.errorMessage = 'Unable to update active status. Please try again.';
    }
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingTechnicianId = null;
    this.errorMessage = '';
    this.resetForm();
  }

  getTechnicianName(id: string): string {
    return this.technicianService.getTechnicianById(id)?.name ?? 'Technician unavailable';
  }

  getAvailabilityClass(availability: TechnicianAvailability): string {
    return `availability-${availability.toLowerCase()}`;
  }

  private refreshData(): void {
    this.technicians = this.technicianService.getAllTechnicians();
    this.assignments = this.assignmentService
      .getAllAssignments()
      .sort((first, second) => second.assignedAt.localeCompare(first.assignedAt));
  }

  private resetForm(): void {
    this.form.reset({
      name: '',
      phone: '',
      categories: [],
      location: '',
      availability: TechnicianAvailability.AVAILABLE,
      isActive: true,
    });
  }
}
