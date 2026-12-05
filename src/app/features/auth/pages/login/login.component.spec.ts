import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../../core/services/auth.service';
import { User, UserRole } from '../../../../core/models/user.model';

describe('LoginComponent', () => {
  let destination: string | null;
  let role: UserRole;

  beforeEach(async () => {
    destination = null;
    role = UserRole.USER;
    await TestBed.configureTestingModule({
      declarations: [LoginComponent],
      imports: [ReactiveFormsModule],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: () => true,
            getCurrentUser: (): User => ({
              id: 'demo',
              name: 'Demo',
              email: 'demo@facility.com',
              phone: '',
              role,
            }),
          },
        },
        {
          provide: Router,
          useValue: {
            navigateByUrl: (url: string) => {
              destination = url;
              return Promise.resolve(true);
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('redirects a user to the user portal after login', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.loginForm.setValue({
      email: 'user@facility.com',
      password: 'user123',
    });

    fixture.componentInstance.submit();

    expect(destination).toBe('/user');
  });

  it('redirects an administrator to the admin portal after login', () => {
    role = UserRole.ADMIN;
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.loginForm.setValue({
      email: 'admin@facility.com',
      password: 'admin123',
    });

    fixture.componentInstance.submit();

    expect(destination).toBe('/admin');
  });
});
