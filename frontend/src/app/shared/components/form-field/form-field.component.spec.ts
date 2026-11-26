import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { FormFieldComponent } from './form-field.component';

describe('FormFieldComponent', () => {
  let component: FormFieldComponent;
  let fixture: ComponentFixture<FormFieldComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FormFieldComponent],
    });

    fixture = TestBed.createComponent(FormFieldComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should render label and attach for attribute matching input id', () => {
    fixture.componentRef.setInput('label', 'Email Address');
    fixture.componentRef.setInput('id', 'email-input');
    fixture.detectChanges();

    const labelEl = fixture.nativeElement.querySelector('label');
    expect(labelEl).toBeTruthy();
    expect(labelEl.getAttribute('for')).toBe('email-input');
    expect(labelEl.textContent).toContain('Email Address');
  });

  it('should render required asterisk when required is true', () => {
    fixture.componentRef.setInput('label', 'Password');
    fixture.componentRef.setInput('id', 'password-input');
    fixture.componentRef.setInput('required', true);
    fixture.detectChanges();

    const labelEl = fixture.nativeElement.querySelector('label');
    expect(labelEl.textContent).toContain('*');
  });

  it('should NOT render label when label input is empty', () => {
    fixture.componentRef.setInput('label', '');
    fixture.detectChanges();

    const labelEl = fixture.nativeElement.querySelector('label');
    expect(labelEl).toBeNull();
  });

  it('should NOT display error message when error exists but isTouchedOrDirty is false', () => {
    fixture.componentRef.setInput('label', 'Username');
    fixture.componentRef.setInput('id', 'username-input');
    fixture.componentRef.setInput('error', 'Username is required');
    fixture.componentRef.setInput('isTouchedOrDirty', false);
    fixture.detectChanges();

    const alertEl = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alertEl).toBeNull();
    expect(component.showError()).toBe(false);
  });

  it('should display error message when error exists AND isTouchedOrDirty is true', () => {
    fixture.componentRef.setInput('label', 'Username');
    fixture.componentRef.setInput('id', 'username-input');
    fixture.componentRef.setInput('error', 'Username is required');
    fixture.componentRef.setInput('isTouchedOrDirty', true);
    fixture.detectChanges();

    const alertEl = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alertEl).toBeTruthy();
    expect(alertEl.textContent).toContain('Username is required');
    expect(component.showError()).toBe(true);
  });
});
