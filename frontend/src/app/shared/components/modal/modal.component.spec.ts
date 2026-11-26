import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
  let component: ModalComponent;
  let fixture: ComponentFixture<ModalComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ModalComponent],
    });

    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should not render backdrop or dialog when isOpen is false', () => {
    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();

    const dialogEl = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialogEl).toBeNull();
  });

  it('should render title and dialog when isOpen is true', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('title', 'Sign In Required');
    fixture.detectChanges();

    const dialogEl = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialogEl).toBeTruthy();

    const titleEl = fixture.nativeElement.querySelector('#modal-title');
    expect(titleEl).toBeTruthy();
    expect(titleEl.textContent).toContain('Sign In Required');
  });

  it('should emit closed event when clicking the backdrop', () => {
    let closedTriggered = false;
    component.closed.subscribe(() => {
      closedTriggered = true;
    });

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const backdropEl: HTMLElement = fixture.nativeElement.querySelector('[role="dialog"]');
    backdropEl.click();

    expect(closedTriggered).toBe(true);
  });

  it('should NOT emit closed when clicking inside the dialog card due to stopPropagation', () => {
    let closedTriggered = false;
    component.closed.subscribe(() => {
      closedTriggered = true;
    });

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const dialogBox: HTMLElement = fixture.nativeElement.querySelector('.shadow-2xl');
    expect(dialogBox).toBeTruthy();

    dialogBox.click();

    expect(closedTriggered).toBe(false);
  });

  it('should emit closed when clicking the close button', () => {
    let closedTriggered = false;
    component.closed.subscribe(() => {
      closedTriggered = true;
    });

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const closeBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Close dialog"]');
    expect(closeBtn).toBeTruthy();

    closeBtn.click();

    expect(closedTriggered).toBe(true);
  });

  it('should emit closed when pressing Escape key while isOpen is true', () => {
    let closedTriggered = false;
    component.closed.subscribe(() => {
      closedTriggered = true;
    });

    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(closedTriggered).toBe(true);
  });

  it('should NOT emit closed when pressing Escape key while isOpen is false', () => {
    let closedTriggered = false;
    component.closed.subscribe(() => {
      closedTriggered = true;
    });

    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(closedTriggered).toBe(false);
  });
});
