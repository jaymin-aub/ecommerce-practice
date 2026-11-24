export interface CartItemModelType {
  productId: number;
  title: string;
  price: number;
  thumbnail: string;
  quantity: number;
  itemTotal: number;
  taxPercentage?: number;
}

export interface CartModelType {
  userId: number;
  items: CartItemModelType[];
  totalQuantity: number;
  subtotal: number;
  tax: number;
  grandTotal: number;
}
