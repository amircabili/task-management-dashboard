import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorPopupService } from '../../../core/ui/error-popup.service';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let fixture: ComponentFixture<LoginPageComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['isAuthenticated', 'login']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    authService.isAuthenticated.and.returnValue(false);
    authService.login.and.returnValue(
      of({
        id: 1,
        name: 'Alice',
        email: 'alice@example.com',
        token: 'alice-token'
      })
    );
    router.navigate.and.resolveTo(true);

    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideNoopAnimations(),
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        {
          provide: ErrorPopupService,
          useValue: jasmine.createSpyObj<ErrorPopupService>('ErrorPopupService', ['showError'])
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPageComponent);
    fixture.componentInstance.loginModel.set({
      email: 'alice@example.com',
      password: 'alice123'
    });
    fixture.detectChanges();
  });

  it('submits login credentials from the native form submit event', async () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.login).toHaveBeenCalledWith('alice@example.com', 'alice123');
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });
});
