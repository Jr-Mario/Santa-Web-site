import mongoose, { Schema, type Model } from 'mongoose';
import type { Category, Coupon, NewsletterSubscriber, Order, Product, Review } from '../types.ts';

const categorySchema = new Schema<Category>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    bannerSubtitle: { type: String, default: '' },
    featured: { type: Boolean, default: false },
  },
  { collection: 'categories', timestamps: false }
);

const productSchema = new Schema<Product>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    category: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    price: { type: Number, required: true },
    discountPrice: { type: Number, default: undefined },
    description: { type: String, default: '' },
    images: { type: [String], default: [] },
    imageFocus: { type: String, default: undefined },
    stock: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    specifications: { type: [{ label: String, value: String }], default: [] },
    sku: { type: String, default: undefined },
    highlights: { type: [String], default: [] },
    inTheBox: { type: String, default: undefined },
    careNote: { type: String, default: undefined },
    featured: { type: Boolean, default: false },
    bestSeller: { type: Boolean, default: false },
    giftTags: { type: [String], default: [] },
    createdAt: { type: String, required: true },
  },
  { collection: 'products', timestamps: false }
);

const reviewSchema = new Schema<Review>(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, required: true, index: true },
    userId: { type: String, default: undefined },
    userName: { type: String, required: true },
    location: { type: String, default: '' },
    rating: { type: Number, required: true },
    title: { type: String, default: '' },
    comment: { type: String, default: '' },
    isSample: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { collection: 'reviews', timestamps: false }
);

const orderSchema = new Schema<Order>(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, required: true, unique: true },
    userId: { type: String, default: undefined, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, required: true },
    shippingAddress: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      pincode: String,
    },
    deliveryMethod: { type: String, default: 'standard' },
    items: {
      type: [
        {
          productId: String,
          name: String,
          image: String,
          price: Number,
          quantity: Number,
        },
      ],
      default: [],
    },
    subtotal: Number,
    couponCode: String,
    discount: Number,
    deliveryCharge: Number,
    total: Number,
    paymentMethod: String,
    paymentMode: String,
    paymentStatus: String,
    paymentReference: String,
    status: String,
    statusHistory: {
      type: [{ status: String, note: String, timestamp: String }],
      default: [],
    },
    createdAt: { type: String, required: true },
  },
  { collection: 'orders', timestamps: false }
);

const couponSchema = new Schema<Coupon>(
  {
    id: { type: String, required: true, unique: true, index: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    discountType: { type: String, enum: ['percent', 'flat'], required: true },
    discountValue: { type: Number, required: true },
    minOrderValue: { type: Number, default: 0 },
    maxDiscount: { type: Number, default: undefined },
    validUntil: { type: String, required: true },
    active: { type: Boolean, default: true },
    usageCount: { type: Number, default: 0 },
  },
  { collection: 'coupons', timestamps: false }
);

const newsletterSchema = new Schema<NewsletterSubscriber>(
  {
    id: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'newsletter_subscribers', timestamps: false }
);

export const CategoryModel: Model<Category> =
  (mongoose.models.Category as Model<Category>) || mongoose.model<Category>('Category', categorySchema);
export const ProductModel: Model<Product> =
  (mongoose.models.Product as Model<Product>) || mongoose.model<Product>('Product', productSchema);
export const ReviewModel: Model<Review> =
  (mongoose.models.Review as Model<Review>) || mongoose.model<Review>('Review', reviewSchema);
export const OrderModel: Model<Order> =
  (mongoose.models.Order as Model<Order>) || mongoose.model<Order>('Order', orderSchema);
export const CouponModel: Model<Coupon> =
  (mongoose.models.Coupon as Model<Coupon>) || mongoose.model<Coupon>('Coupon', couponSchema);
export const NewsletterModel: Model<NewsletterSubscriber> =
  (mongoose.models.NewsletterSubscriber as Model<NewsletterSubscriber>) ||
  mongoose.model<NewsletterSubscriber>('NewsletterSubscriber', newsletterSchema);
