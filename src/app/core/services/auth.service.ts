import { Injectable, signal, WritableSignal } from '@angular/core';
import { STORAGE_KEYS, StorageService } from './storage.service';
import { User, UserRole } from '../models/user.model';

interface DemoAccount {
  email: string;
  password: string;
  user: User;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'admin@facility.com',
    password: 'admin123',
    user: {
      id: 'admin-1',
      name: 'Facility Administrator',
      email: 'admin@facility.com',
      phone: '',
      role: UserRole.ADMIN,
    },
  },
  {
    email: 'user@facility.com',
    password: 'user123',
    user: {
      id: 'user-1',
      name: 'Facility User',
      email: 'user@facility.com',
      phone: '',
      role: UserRole.USER,
    },
  },
];

@Injectable()
export class AuthService {
  private readonly currentUser: WritableSignal<User | null>;

  constructor(private readonly storageService: StorageService) {
    this.currentUser = signal(this.restoreUser());
  }

  login(email: string, password: string): boolean {
    const account = DEMO_ACCOUNTS.find(
      (candidate) => candidate.email === email.trim().toLowerCase()
        && candidate.password === password,
    );

    if (!account) {
      return false;
    }

    this.storageService.setItem(STORAGE_KEYS.currentUser, account.user);
    this.currentUser.set(account.user);
    return true;
  }

  logout(): void {
    this.storageService.removeItem(STORAGE_KEYS.currentUser);
    this.currentUser.set(null);
  }

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }

  getCurrentUser(): User | null {
    return this.currentUser();
  }

  private restoreUser(): User | null {
    const user = this.storageService.getItem<User>(STORAGE_KEYS.currentUser);
    if (
      user
      && typeof user.id === 'string'
      && typeof user.name === 'string'
      && typeof user.email === 'string'
      && typeof user.phone === 'string'
      && (user.role === UserRole.ADMIN || user.role === UserRole.USER)
    ) {
      return user;
    }

    this.storageService.removeItem(STORAGE_KEYS.currentUser);
    return null;
  }
}
