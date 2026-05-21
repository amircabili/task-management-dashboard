import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  email,
  FormField,
  form,
  minLength,
  required,
  submit
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorPopupService } from '../../../core/ui/error-popup.service';

@Component({
  selector: 'app-login-page',
  imports: [
    FormField,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginPageComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly errorPopupService = inject(ErrorPopupService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal(false);
  readonly hidePassword = signal(true);

  readonly loginModel = signal({ email: '', password: '' });
  readonly loginForm = form(this.loginModel, (fields) => {
    required(fields.email, { message: 'נא להזין אימייל' });
    email(fields.email, { message: 'נא להזין אימייל תקין' });
    required(fields.password);
    minLength(fields.password, 4, { message: 'סיסמה חייבת להכיל לפחות 4 תווים' });
  });

  constructor() {
    if (this.authService.isAuthenticated()) {
      void this.router.navigate(['/dashboard']);
    }
  }

  togglePasswordVisibility(): void {
    this.hidePassword.update((value) => !value);
  }

  submitForm(): void {
    if (this.isLoading()) {
      return;
    }

    void submit(this.loginForm, {
      action: async () => {
        this.isLoading.set(true);
        const { email, password } = this.loginModel();

        try {
          await firstValueFrom(
            this.authService.login(email, password).pipe(takeUntilDestroyed(this.destroyRef))
          );
          await this.router.navigate(['/dashboard']);
        } catch (error: unknown) {
          this.errorPopupService.showError(error, 'לא ניתן להתחבר כרגע.');
        } finally {
          this.isLoading.set(false);
        }
      }
    });
  }
}
