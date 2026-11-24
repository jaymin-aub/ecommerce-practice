export type ProductModelType = {
  id: number;
  title: string;
  description: string;
  price: number;
  discountPercentage?: number;
  taxPercentage?: number;
  rating: number;
  stock: number;
  brand: string;
  category: string;
  thumbnail: string;
  images: string[];
};
