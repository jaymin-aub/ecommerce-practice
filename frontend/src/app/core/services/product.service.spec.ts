import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product.service';
import { API_BASE_URL } from '../config/api.config';
import type { ApiResponse, PaginationMeta, ProductDto } from '@shared';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  const mockProduct: ProductDto = {
    id: 1,
    title: 'Test Phone',
    description: 'Test description',
    price: 499.99,
    stock: 10,
    brand: 'Apple',
    category: 'smartphones',
    thumbnail: 'https://example.com/phone.jpg',
    images: ['https://example.com/phone.jpg'],
    rating: 4.8,
  };

  const mockPagination: PaginationMeta = {
    total: 30,
    page: 1,
    limit: 10,
    totalPages: 3,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should initialize with default empty/null states', () => {
    expect(service.products()).toEqual([]);
    expect(service.pagination()).toBeNull();
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
  });

  it('should fetch products and update signals on success', async () => {
    const fetchPromise = service.fetchProducts(1, 10);

    expect(service.loading()).toBe(true);
    expect(service.error()).toBeNull();

    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=10`);
    expect(req.request.method).toBe('GET');

    const mockResponse: ApiResponse<readonly ProductDto[]> = {
      success: true,
      message: 'Products fetched successfully',
      pagination: mockPagination,
      data: [mockProduct],
    };

    req.flush(mockResponse);

    await fetchPromise;

    expect(service.loading()).toBe(false);
    expect(service.products()).toEqual([mockProduct]);
    expect(service.pagination()).toEqual(mockPagination);
    expect(service.error()).toBeNull();
  });

  it('should handle HTTP error and set error message signal', async () => {
    const fetchPromise = service.fetchProducts(1, 10);

    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=10`);
    expect(req.request.method).toBe('GET');

    req.flush(
      { message: 'Internal Server Error' },
      { status: 500, statusText: 'Server Error' }
    );

    await fetchPromise;

    expect(service.loading()).toBe(false);
    expect(service.error()).toContain('Internal Server Error');
    expect(service.products()).toEqual([]);
  });

  it('should decrement stock correctly and prevent negative stock', async () => {
    const fetchPromise = service.fetchProducts(1, 10);
    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=10`);
    req.flush({ data: [{ ...mockProduct, stock: 2 }], pagination: mockPagination });
    await fetchPromise;

    expect(service.products()[0].stock).toBe(2);

    service.decrementStock(1, 1);
    expect(service.products()[0].stock).toBe(1);

    service.decrementStock(1, 1);
    expect(service.products()[0].stock).toBe(0);

    // Boundary check: cannot drop below 0
    service.decrementStock(1, 1);
    expect(service.products()[0].stock).toBe(0);
  });

  it('should restore stock correctly', async () => {
    const fetchPromise = service.fetchProducts(1, 10);
    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=10`);
    req.flush({ data: [{ ...mockProduct, stock: 1 }], pagination: mockPagination });
    await fetchPromise;

    service.restoreStock(1, 3);
    expect(service.products()[0].stock).toBe(4);
  });
});
