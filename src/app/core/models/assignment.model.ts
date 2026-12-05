export interface Assignment {
  id: string;
  ticketId: string;
  technicianId: string;
  assignedBy: string;
  assignedAt: string;
}

export type NewAssignment = Omit<Assignment, 'id' | 'assignedAt'>;
