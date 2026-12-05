import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    _state: RouterStateSnapshot,
  ): boolean | UrlTree {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return this.router.createUrlTree(['/login']);
    }

    const requiredRole = route.data['role'];
    if (
      requiredRole !== UserRole.ADMIN
      && requiredRole !== UserRole.USER
    ) {
      return this.dashboardUrl(currentUser.role);
    }

    return currentUser.role === requiredRole
      ? true
      : this.dashboardUrl(currentUser.role);
  }

  private dashboardUrl(role: UserRole): UrlTree {
    return this.router.createUrlTree([
      role === UserRole.ADMIN ? '/admin' : '/user',
    ]);
  }
}
