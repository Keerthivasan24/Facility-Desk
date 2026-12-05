export type NotificationChannel = 'SMS' | 'WHATSAPP';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface Notification {
  id: string;
  ticketId: string;
  technicianId: string;
  message: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  createdAt: string;
}

export type NewNotification = Omit<Notification, 'id' | 'status' | 'createdAt'>;
