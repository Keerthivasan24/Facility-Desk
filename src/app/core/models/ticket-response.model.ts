export enum TicketResponseType {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  NOT_COMPLETED = 'NOT_COMPLETED',
}

export interface TicketResponse {
  id: string;
  ticketId: string;
  technicianId: string;
  type: TicketResponseType;
  message: string;
  reason?: string;
  completionNotes?: string;
  createdAt: string;
}

export type NewTicketResponse = Omit<TicketResponse, 'id' | 'createdAt'>;
