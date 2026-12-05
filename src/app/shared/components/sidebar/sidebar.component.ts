import { Component } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models/user.model';

interface NavigationItem {
  label: string;
  route: string;
  exact: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly navigationItems: NavigationItem[];

  constructor(authService: AuthService) {
    const role = authService.getCurrentUser()?.role;
    this.navigationItems = role === UserRole.ADMIN
      ? [
          { label: 'Dashboard', route: '/admin', exact: true },
          { label: 'All Tickets', route: '/admin/tickets', exact: false },
          { label: 'Technicians', route: '/admin/technicians', exact: false },
        ]
      : role === UserRole.USER
        ? [
            { label: 'Dashboard', route: '/user', exact: true },
            { label: 'Raise Ticket', route: '/user/create-ticket', exact: false },
            { label: 'My Tickets', route: '/user/tickets', exact: false },
          ]
        : [];
  }
}
