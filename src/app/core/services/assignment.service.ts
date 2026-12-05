import { Injectable } from '@angular/core';
import { Assignment, NewAssignment } from '../models/assignment.model';
import { isRecord } from '../utils/model-guards';
import { generateUniqueId } from '../utils/id-generator';
import { STORAGE_KEYS, StorageService } from './storage.service';

function isAssignment(value: unknown): value is Assignment {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['ticketId'] === 'string' &&
    typeof value['technicianId'] === 'string' &&
    typeof value['assignedBy'] === 'string' &&
    typeof value['assignedAt'] === 'string'
  );
}

@Injectable()
export class AssignmentService {
  constructor(private readonly storageService: StorageService) {}

  getAllAssignments(): Assignment[] {
    return this.readAssignments();
  }

  getAssignmentsByTicketId(ticketId: string): Assignment[] {
    return this.readAssignments().filter((assignment) => assignment.ticketId === ticketId);
  }

  createAssignment(assignment: NewAssignment): Assignment {
    const assignments = this.readAssignments();
    const createdAssignment: Assignment = {
      ...assignment,
      id: generateUniqueId(
        'assignment',
        assignments.map((item) => item.id),
      ),
      assignedAt: new Date().toISOString(),
    };
    this.storageService.setItem(STORAGE_KEYS.assignments, [...assignments, createdAssignment]);
    return createdAssignment;
  }

  private readAssignments(): Assignment[] {
    const storedAssignments = this.storageService.getItem<unknown>(STORAGE_KEYS.assignments);
    return Array.isArray(storedAssignments) ? storedAssignments.filter(isAssignment) : [];
  }
}
