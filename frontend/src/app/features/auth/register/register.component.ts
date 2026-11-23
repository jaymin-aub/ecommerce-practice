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
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
  ],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  readonly router = inject(Router);
  readonly cdr = inject(ChangeDetectorRef);

  readonly success = output<void>();

  readonly registerForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
  });

  get emailError(): string | null {
    const control = this.registerForm.controls.email;
    if (control.errors?.['required']) {
      return 'Email is required';
    }
    if (control.errors?.['email']) {
      return 'Please enter a valid email address';
    }
    return null;
  }

  get isEmailTouchedOrDirty(): boolean {
    const control = this.registerForm.controls.email;
    return control.touched || control.dirty;
  }

  get usernameError(): string | null {
    const control = this.registerForm.controls.username;
    if (control.errors?.['required']) {
      return 'Username is required';
    }
    if (control.errors?.['minlength']) {
      return 'Username must be at least 3 characters';
    }
    return null;
  }

  get isUsernameTouchedOrDirty(): boolean {
    const control = this.registerForm.controls.username;
    return control.touched || control.dirty;
  }

  get passwordError(): string | null {
    const control = this.registerForm.controls.password;
    if (control.errors?.['required']) {
      return 'Password is required';
    }
    if (control.errors?.['minlength']) {
      return 'Password must be at least 6 characters';
    }
    return null;
  }

  get isPasswordTouchedOrDirty(): boolean {
    const control = this.registerForm.controls.password;
    return control.touched || control.dirty;
  }

  get firstNameError(): string | null {
    const control = this.registerForm.controls.firstName;
    if (control.errors?.['required']) {
      return 'First name is required';
    }
    return null;
  }

  get isFirstNameTouchedOrDirty(): boolean {
    const control = this.registerForm.controls.firstName;
    return control.touched || control.dirty;
  }

  get lastNameError(): string | null {
    const control = this.registerForm.controls.lastName;
    if (control.errors?.['required']) {
      return 'Last name is required';
    }
    return null;
  }

  get isLastNameTouchedOrDirty(): boolean {
    const control = this.registerForm.controls.lastName;
    return control.touched || control.dirty;
  }

  async onSubmit(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.cdr.markForCheck();
      return;
    }

    await this.authService.signup(this.registerForm.getRawValue());
    this.cdr.markForCheck();

    if (!this.authService.error()) {
      this.success.emit();
      void this.router.navigate(['/']);
    }
  }

  navigateToLogin(event?: Event): void {
    event?.preventDefault();
    void this.router.navigate(['/login']);
  }
}
