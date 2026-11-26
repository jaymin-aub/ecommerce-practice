import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ProductCardComponent } from './product-card.component';
import type { ProductDto } from '@shared';

describe('ProductCardComponent', () => {
  let fixture: ComponentFixture<ProductCardComponent>;
  let component: ProductCardComponent;
  let compiled: HTMLElement;

  const mockProduct: ProductDto = {
    id: 1,
    title: 'Test Phone',
    description: 'A reliable smartphone designed for unit testing.',
    price: 499.99,
    rating: 4.8,
    stock: 10,
    brand: 'Apple',
    category: 'smartphones',
    thumbnail: 'https://example.com/phone.jpg',
    images: ['https://example.com/phone.jpg'],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('product', mockProduct);
    fixture.detectChanges();
    compiled = fixture.nativeElement as HTMLElement;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should render product title and formatted price', () => {
    expect(compiled.querySelector('h3')?.textContent).toContain('Test Phone');
    expect(compiled.textContent).toContain('$499.99');
  });

  it('should render "In Stock" badge when stock > 5', () => {
    expect(compiled.textContent).toContain('In Stock');
  });

  it('should render "Only 3 left!" badge when stock is between 1 and 5', () => {
    fixture.componentRef.setInput('product', { ...mockProduct, stock: 3 });
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Only 3 left!');
  });

  it('should render "Out of Stock" state and disable the button when stock is 0', () => {
    fixture.componentRef.setInput('product', { ...mockProduct, stock: 0 });
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Out of Stock');
    expect(component.isOutOfStock()).toBe(true);

    const button = compiled.querySelector('button');
    expect(button?.hasAttribute('disabled')).toBe(true);
  });

  it('should emit product id when addToCart is triggered', () => {
    let emittedId: number | undefined;
    component.addToCart.subscribe((id: number) => {
      emittedId = id;
    });

    component.onAddToCart();
    expect(emittedId).toBe(1);
  });

  it('should not emit product id when out of stock', () => {
    fixture.componentRef.setInput('product', { ...mockProduct, stock: 0 });
    fixture.detectChanges();

    let emittedId: number | undefined;
    component.addToCart.subscribe((id: number) => {
      emittedId = id;
    });

    component.onAddToCart();
    expect(emittedId).toBeUndefined();
  });
});
