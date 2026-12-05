import { Injectable } from '@angular/core';

export const STORAGE_KEYS = {
  currentUser: 'facility-service-desk.current-user',
  tickets: 'facility-service-desk.tickets',
  technicians: 'facility-service-desk.technicians',
  assignments: 'facility-service-desk.assignments',
  notifications: 'facility-service-desk.notifications',
  ticketResponses: 'facility-service-desk.ticket-responses',
} as const;

@Injectable()
export class StorageService {
  setItem<T>(key: string, value: T): void {
    const storage = this.getStorage();
    if (!storage) {
      return;
    }

    const serializedValue = JSON.stringify(value);
    if (serializedValue === undefined) {
      throw new TypeError('Storage values must be JSON serializable.');
    }

    storage.setItem(key, serializedValue);
  }

  getItem<T>(key: string): T | null {
    const storage = this.getStorage();
    if (!storage) {
      return null;
    }

    const storedValue = storage.getItem(key);
    if (storedValue === null) {
      return null;
    }

    try {
      return JSON.parse(storedValue) as T;
    } catch (error: unknown) {
      if (error instanceof SyntaxError) {
        storage.removeItem(key);
        return null;
      }

      throw error;
    }
  }

  removeItem(key: string): void {
    this.clearItem(key);
  }

  clearItem(key: string): void {
    this.getStorage()?.removeItem(key);
  }

  clear(): void {
    Object.values(STORAGE_KEYS).forEach((key) => this.clearItem(key));
  }

  private getStorage(): Storage | null {
    return typeof window === 'undefined' ? null : window.localStorage;
  }
}
