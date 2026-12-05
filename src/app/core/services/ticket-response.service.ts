import { Injectable } from '@angular/core';
import {
  NewTicketResponse,
  TicketResponse,
  TicketResponseType,
} from '../models/ticket-response.model';
import { isEnumValue, isOptionalString, isRecord } from '../utils/model-guards';
import { generateUniqueId } from '../utils/id-generator';
import { STORAGE_KEYS, StorageService } from './storage.service';

const RESPONSE_TYPES = Object.values(TicketResponseType);

function isTicketResponse(value: unknown): value is TicketResponse {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['ticketId'] === 'string' &&
    typeof value['technicianId'] === 'string' &&
    isEnumValue(value['type'], RESPONSE_TYPES) &&
    typeof value['message'] === 'string' &&
    isOptionalString(value['reason']) &&
    isOptionalString(value['completionNotes']) &&
    typeof value['createdAt'] === 'string'
  );
}

@Injectable()
export class TicketResponseService {
  constructor(private readonly storageService: StorageService) {}

  getAllResponses(): TicketResponse[] {
    return this.readResponses();
  }

  getResponsesByTicketId(ticketId: string): TicketResponse[] {
    return this.readResponses()
      .filter((response) => response.ticketId === ticketId)
      .sort((first, second) => first.createdAt.localeCompare(second.createdAt));
  }

  createResponse(response: NewTicketResponse): TicketResponse {
    const responses = this.readResponses();
    const createdResponse: TicketResponse = {
      ...response,
      id: generateUniqueId(
        'ticket-response',
        responses.map((item) => item.id),
      ),
      createdAt: new Date().toISOString(),
    };
    this.storageService.setItem(STORAGE_KEYS.ticketResponses, [...responses, createdResponse]);
    return createdResponse;
  }

  private readResponses(): TicketResponse[] {
    const storedResponses = this.storageService.getItem<unknown>(STORAGE_KEYS.ticketResponses);
    return Array.isArray(storedResponses) ? storedResponses.filter(isTicketResponse) : [];
  }
}
