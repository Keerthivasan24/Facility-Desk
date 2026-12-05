import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { UserRole } from './core/models/user.model';
import { HomeRedirectComponent } from './home-redirect.component';

const routes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./features/auth/auth.module').then((module) => module.AuthModule),
  },
  {
    path: 'user',
    canActivate: [AuthGuard],
    data: { role: UserRole.USER },
    loadChildren: () =>
      import('./features/user/user.module').then((module) => module.UserModule),
  },
  {
    path: 'admin',
    canActivate: [AuthGuard],
    data: { role: UserRole.ADMIN },
    loadChildren: () =>
      import('./features/admin/admin.module').then((module) => module.AdminModule),
  },
  {
    path: '',
    canActivate: [AuthGuard],
    pathMatch: 'full',
    component: HomeRedirectComponent,
  },
  { path: '**', canActivate: [AuthGuard], component: HomeRedirectComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
