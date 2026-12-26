export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  createdAt: string;
  lastLoginAt?: string;
  loginCount?: number;
  orderCount?: number;
  totalSpent?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  bannerSubtitle: string;
  featured: boolean;
  productCount?: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  categoryName: string;
  price: number;
  discountPrice?: number;
  description: string;
  images: string[];
  imageFocus?: string;
  stock: number;
  rating: number;
  reviewCount: number;
  specifications: ProductSpec[];
  sku?: string;
  highlights?: string[];
  inTheBox?: string;
  careNote?: string;
  featured: boolean;
  bestSeller: boolean;
  giftTags?: ('him' | 'her' | 'kids' | 'under-500' | 'under-1000' | 'premium')[];
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  userName: string;
  location: string;
  rating: number;
  title: string;
  comment: string;
  isSample?: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  categoryName: string;
  image: string;
  imageFocus?: string;
  price: number;
  originalPrice: number;
  stock: number;
  quantity: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  deliveryMethod: 'standard' | 'express' | 'gift-wrap';
  items: OrderItem[];
  subtotal: number;
  couponCode?: string;
  discount: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: 'razorpay' | 'cod';
  paymentMode: 'live' | 'test' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'failed';
  paymentReference?: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; note: string; timestamp: string }[];
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  validUntil: string;
  active: boolean;
  usageCount: number;
}
