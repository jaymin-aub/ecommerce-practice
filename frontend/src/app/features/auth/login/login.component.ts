import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  output,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AlertComponent, ButtonComponent, FormFieldComponent } from '../../../shared';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
  ],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  readonly router = inject(Router);
  readonly cdr = inject(ChangeDetectorRef);

  readonly success = output<void>();

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  get emailError(): string | null {
    const control = this.loginForm.controls.email;
    if (control.errors?.['required']) {
      return 'Email is required';
    }
    if (control.errors?.['email']) {
      return 'Please enter a valid email address';
    }
    return null;
  }

  get isEmailTouchedOrDirty(): boolean {
    const control = this.loginForm.controls.email;
    return control.touched || control.dirty;
  }

  get passwordError(): string | null {
    const control = this.loginForm.controls.password;
    if (control.errors?.['required']) {
      return 'Password is required';
    }
    if (control.errors?.['minlength']) {
      return 'Password must be at least 6 characters';
    }
    return null;
  }

  get isPasswordTouchedOrDirty(): boolean {
    const control = this.loginForm.controls.password;
    return control.touched || control.dirty;
  }

  async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.cdr.markForCheck();
      return;
    }

    await this.authService.login(this.loginForm.getRawValue());
    this.cdr.markForCheck();

    if (!this.authService.error()) {
      this.success.emit();
      void this.router.navigate(['/']);
    }
  }

  navigateToRegister(event?: Event): void {
    event?.preventDefault();
    void this.router.navigate(['/register']);
  }
}
