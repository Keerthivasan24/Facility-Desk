import { Injectable } from '@angular/core';
import { NewNotification, Notification } from '../models/notification.model';
import { Technician } from '../models/technician.model';
import { Ticket } from '../models/ticket.model';
import { isRecord } from '../utils/model-guards';
import { generateUniqueId } from '../utils/id-generator';
import { STORAGE_KEYS, StorageService } from './storage.service';

function isNotification(value: unknown): value is Notification {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['ticketId'] === 'string' &&
    typeof value['technicianId'] === 'string' &&
    typeof value['message'] === 'string' &&
    (value['channel'] === 'SMS' || value['channel'] === 'WHATSAPP') &&
    (value['status'] === 'PENDING' || value['status'] === 'SENT' || value['status'] === 'FAILED') &&
    typeof value['createdAt'] === 'string'
  );
}

@Injectable()
export class NotificationService {
  constructor(private readonly storageService: StorageService) {}

  getAllNotifications(): Notification[] {
    return this.readNotifications();
  }

  getNotificationsByTicketId(ticketId: string): Notification[] {
    return this.readNotifications().filter((notification) => notification.ticketId === ticketId);
  }

  createNotification(notification: NewNotification): Notification {
    const notifications = this.readNotifications();
    const createdNotification: Notification = {
      ...notification,
      id: generateUniqueId(
        'notification',
        notifications.map((item) => item.id),
      ),
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    this.storageService.setItem(STORAGE_KEYS.notifications, [
      ...notifications,
      createdNotification,
    ]);
    return createdNotification;
  }

  createAssignmentNotification(ticket: Ticket, technician: Technician): Notification {
    return this.createNotification({
      ticketId: ticket.id,
      technicianId: technician.id,
      channel: 'WHATSAPP',
      message: this.buildAssignmentMessage(ticket, technician),
    });
  }

  buildAssignmentMessage(ticket: Ticket, technician: Technician): string {
    return `Hello ${technician.name},

A new maintenance request has been assigned to you.

Ticket ID: ${ticket.id}
Issue: ${ticket.title}
Description: ${ticket.description}
Category: ${ticket.category}
Priority: ${ticket.priority}
Location: ${ticket.location}

Please review the request and update the work status.

Thank you,
Facility Service Desk`;
  }

  private readNotifications(): Notification[] {
    const storedNotifications = this.storageService.getItem<unknown>(STORAGE_KEYS.notifications);
    return Array.isArray(storedNotifications) ? storedNotifications.filter(isNotification) : [];
  }
}
