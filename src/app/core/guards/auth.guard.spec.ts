import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterModule,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { User, UserRole } from '../models/user.model';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let router: Router;
  let currentUser: User | null;

  beforeEach(() => {
    currentUser = null;
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [
        AuthGuard,
        {
          provide: AuthService,
          useValue: { getCurrentUser: () => currentUser },
        },
      ],
    });
    guard = TestBed.inject(AuthGuard);
    router = TestBed.inject(Router);
  });

  function canActivate(role?: UserRole): boolean | UrlTree {
    const route = { data: role ? { role } : {} } as ActivatedRouteSnapshot;
    return guard.canActivate(route, {} as RouterStateSnapshot);
  }

  it('redirects unauthenticated visitors to login', () => {
    expect(router.serializeUrl(canActivate() as UrlTree)).toBe('/login');
  });

  it('allows users into their portal and redirects them away from admin', () => {
    currentUser = { id: 'user-1', name: 'User', email: 'user@facility.com', phone: '', role: UserRole.USER };

    expect(canActivate(UserRole.USER)).toBe(true);
    expect(router.serializeUrl(canActivate(UserRole.ADMIN) as UrlTree)).toBe('/user');
    expect(router.serializeUrl(canActivate() as UrlTree)).toBe('/user');
  });

  it('allows admins into their portal and redirects them away from user', () => {
    currentUser = { id: 'admin-1', name: 'Admin', email: 'admin@facility.com', phone: '', role: UserRole.ADMIN };

    expect(canActivate(UserRole.ADMIN)).toBe(true);
    expect(router.serializeUrl(canActivate(UserRole.USER) as UrlTree)).toBe('/admin');
    expect(router.serializeUrl(canActivate() as UrlTree)).toBe('/admin');
  });
});
