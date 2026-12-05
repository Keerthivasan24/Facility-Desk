import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { STORAGE_KEYS, StorageService } from './storage.service';
import { UserRole } from '../models/user.model';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AuthService, StorageService],
    });
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('authenticates the demo administrator and persists the role', () => {
    expect(authService.login('admin@facility.com', 'admin123')).toBe(true);
    expect(authService.getCurrentUser()?.role).toBe(UserRole.ADMIN);
    expect(authService.isAuthenticated()).toBe(true);
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEYS.currentUser) ?? '{}').role,
    ).toBe(UserRole.ADMIN);
  });

  it('authenticates the demo user and rejects invalid credentials', () => {
    expect(authService.login('user@facility.com', 'user123')).toBe(true);
    expect(authService.getCurrentUser()?.role).toBe(UserRole.USER);
    expect(authService.login('user@facility.com', 'incorrect')).toBe(false);
    expect(authService.getCurrentUser()?.role).toBe(UserRole.USER);
  });

  it('restores the authenticated user from LocalStorage', () => {
    authService.login('user@facility.com', 'user123');

    const restoredService = new AuthService(TestBed.inject(StorageService));

    expect(restoredService.isAuthenticated()).toBe(true);
    expect(restoredService.getCurrentUser()?.role).toBe(UserRole.USER);
  });

  it('removes only the auth session on logout', () => {
    localStorage.setItem('unrelated-app-data', 'keep');
    authService.login('admin@facility.com', 'admin123');

    authService.logout();

    expect(authService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.currentUser)).toBeNull();
    expect(localStorage.getItem('unrelated-app-data')).toBe('keep');
  });
});
