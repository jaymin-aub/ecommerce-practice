import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { CartItemComponent } from './cart-item.component';
import type { CartItemDto } from '@shared';

describe('CartItemComponent', () => {
  let component: CartItemComponent;
  let fixture: ComponentFixture<CartItemComponent>;

  const mockItem: CartItemDto = {
    productId: 101,
    title: 'Wireless Headphones',
    price: 99.99,
    thumbnail: 'https://example.com/headphones.jpg',
    quantity: 2,
    itemTotal: 199.98,
    taxPercentage: 18,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CartItemComponent],
    });

    fixture = TestBed.createComponent(CartItemComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', mockItem);
    fixture.detectChanges();
  });

  it('should render item details correctly', () => {
    const titleEl = fixture.nativeElement.querySelector('h4');
    expect(titleEl?.textContent).toContain('Wireless Headphones');

    const priceEl = fixture.nativeElement.querySelector('p');
    expect(priceEl?.textContent).toContain('$99.99');

    const quantitySpan = fixture.nativeElement.querySelector('span.min-w-7');
    expect(quantitySpan?.textContent.trim()).toBe('2');

    const totalSpan = fixture.nativeElement.querySelector('span.text-sm.font-bold');
    expect(totalSpan?.textContent).toContain('$199.98');
  });

  it('should emit incremented quantity when + button is clicked', () => {
    let emittedQuantity: number | null = null;
    component.updateQuantity.subscribe((q) => {
      emittedQuantity = q;
    });

    const plusBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Increase quantity"]',
    );
    expect(plusBtn).toBeTruthy();
    plusBtn.click();

    expect(emittedQuantity).toBe(3);
  });

  it('should emit decremented quantity when - button is clicked and quantity > 1', () => {
    let emittedQuantity: number | null = null;
    component.updateQuantity.subscribe((q) => {
      emittedQuantity = q;
    });

    const minusBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Decrease quantity"]',
    );
    expect(minusBtn).toBeTruthy();
    expect(minusBtn.disabled).toBe(false);
    minusBtn.click();

    expect(emittedQuantity).toBe(1);
  });

  it('should disable - button when quantity is 1 and not emit', () => {
    fixture.componentRef.setInput('item', { ...mockItem, quantity: 1, itemTotal: 99.99 });
    fixture.detectChanges();

    let emittedQuantity: number | null = null;
    component.updateQuantity.subscribe((q) => {
      emittedQuantity = q;
    });

    const minusBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Decrease quantity"]',
    );
    expect(minusBtn.disabled).toBe(true);

    component.onDecrement();
    expect(emittedQuantity).toBeNull();
  });

  it('should emit remove event when trash button is clicked', () => {
    let removeEmitted = false;
    component.remove.subscribe(() => {
      removeEmitted = true;
    });

    const removeBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Remove item"]',
    );
    expect(removeBtn).toBeTruthy();
    removeBtn.click();

    expect(removeEmitted).toBe(true);
  });
});
