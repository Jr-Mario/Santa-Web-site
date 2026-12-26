import 'dotenv/config';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import {
  isSafeImageUrl,
  isValidEmail,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signToken,
  slugify,
  TEST_PAYMENT_SECRET,
  toPublicUser,
  type AuthedRequest,
} from './server/middleware.ts';
import { connectMongo, getMongoStatus } from './server/mongo.ts';
import {
  hydrateStoreFromMongo,
  loadOrdersFromMongo,
  loadStore,
  persistOrderBundleToMongo,
  persistOrderToMongo,
  saveStore,
} from './server/store.ts';
import {
  createUserRecord,
  findUserByEmail,
  findUserById,
  hasAnyAdminUser,
  listAllUsers,
  listLoginActivity,
  recordLoginActivity,
  updateUserRecord,
} from './server/userRepository.ts';
import type { Coupon, Order, OrderItem, OrderStatus, Product, Review, User } from './server/types.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

// Ephemeral in-memory password reset tokens (never hardcoded, expire in 15 mins)
const resetTokens = new Map<string, { userId: string; expiresAt: number }>();

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

function computeCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (!coupon.active) return 0;
  if (new Date(coupon.validUntil + 'T23:59:59Z').getTime() < Date.now()) return 0;
  if (subtotal < coupon.minOrderValue) return 0;
  let discount = coupon.discountType === 'percent'
    ? Math.round((subtotal * coupon.discountValue) / 100)
    : coupon.discountValue;
  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  return Math.min(discount, subtotal);
}

function computeDeliveryCharge(deliveryMethod: string, subtotalAfterDiscount: number): number {
  if (deliveryMethod === 'gift-wrap') return 199;
  if (deliveryMethod === 'express') return subtotalAfterDiscount >= 4999 ? 0 : 249;
  return subtotalAfterDiscount >= 1999 ? 0 : 129;
}

function getEnvAdminConfig(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (email && password) {
    return { email, password };
  }
  return null;
}

function getRazorpayConfig(): { keyId: string; keySecret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (keyId && keySecret) {
    return { keyId, keySecret };
  }
  return null;
}

// ---------- Health & Config Status ----------
app.get('/api/health', (_req: Request, res: Response) => {
  const mongo = getMongoStatus();
  res.json({
    ok: true,
    database: mongo.connected ? 'mongodb-connected' : mongo.configured ? 'mongodb-error' : 'local-fallback-awaiting-uri',
    mongo,
    payments: getRazorpayConfig() ? 'razorpay-live' : 'built-in-test-mode',
  });
});

app.post('/api/health/reconnect-mongo', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const connected = await connectMongo();
    if (connected) {
      await hydrateStoreFromMongo();
    }
    res.json({ connected, mongo: getMongoStatus() });
  } catch (err) {
    next(err);
  }
});

// ---------- Authentication ----------
app.get('/api/auth/admin-status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const envAdmin = getEnvAdminConfig();
    const hasClaimedAdmin = await hasAnyAdminUser();
    res.json({
      configured: Boolean(envAdmin) || hasClaimedAdmin,
      usesEnvConfig: Boolean(envAdmin),
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/claim-admin', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      res.status(409).json({ error: 'Admin account is already configured via environment variables.' });
      return;
    }
    if (await hasAnyAdminUser()) {
      res.status(409).json({ error: 'An administrator account has already been created.' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter a valid name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }
    if (await findUserByEmail(email)) {
      res.status(409).json({ error: 'This email is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const adminUser = await createUserRecord({
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone: '',
      passwordHash,
      role: 'admin',
      lastLoginAt: new Date().toISOString(),
      loginCount: 0,
      createdAt: new Date().toISOString(),
    });
    await recordLoginActivity({
      user: adminUser,
      action: 'admin-claim',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    const token = signToken(adminUser);
    res.status(201).json({
      token,
      user: toPublicUser(adminUser),
      savedTo: getMongoStatus().connected ? 'mongodb' : 'local',
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    if (await findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUserRecord({
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      passwordHash,
      role: 'customer',
      lastLoginAt: new Date().toISOString(),
      loginCount: 0,
      createdAt: new Date().toISOString(),
    });
    await recordLoginActivity({
      user,
      action: 'register',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: toPublicUser(user),
      savedTo: getMongoStatus().connected ? 'mongodb' : 'local',
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const envAdmin = getEnvAdminConfig();

    // Environment-configured admin always overrides fallback hash
    if (envAdmin && email === envAdmin.email) {
      const envBuf = Buffer.from(envAdmin.password, 'utf-8');
      const passBuf = Buffer.from(password, 'utf-8');
      const matches = envBuf.length === passBuf.length && crypto.timingSafeEqual(envBuf, passBuf);
      if (!matches) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      let adminUser = await findUserByEmail(email);
      if (!adminUser) {
        adminUser = await createUserRecord({
          id: 'usr-admin-env',
          name: 'Store Administrator',
          email: envAdmin.email,
          phone: '',
          passwordHash: await bcrypt.hash(password, 10),
          role: 'admin',
          lastLoginAt: new Date().toISOString(),
          loginCount: 0,
          createdAt: new Date().toISOString(),
        });
      } else if (adminUser.role !== 'admin') {
        adminUser = (await updateUserRecord(adminUser.id, { role: 'admin' })) || adminUser;
      }
      await recordLoginActivity({
        user: adminUser,
        action: 'login',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      const token = signToken(adminUser);
      res.json({
        token,
        user: toPublicUser(adminUser),
        savedTo: getMongoStatus().connected ? 'mongodb' : 'local',
      });
      return;
    }

    const user = await findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    await recordLoginActivity({
      user,
      action: 'login',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    const updatedUser = (await findUserById(user.id)) || user;
    const token = signToken(updatedUser);
    res.json({
      token,
      user: toPublicUser(updatedUser),
      savedTo: getMongoStatus().connected ? 'mongodb' : 'local',
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.auth?.userId ? await findUserById(req.auth.userId) : null;
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/forgot-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const user = await findUserByEmail(email);
    if (!user) {
      res.json({
        message: 'If an account matches that email, password reset instructions have been prepared.',
      });
      return;
    }
    const token = crypto.randomBytes(16).toString('hex');
    resetTokens.set(token, { userId: user.id, expiresAt: Date.now() + 15 * 60 * 1000 });
    // Clearly labelled development reset link since email SMTP is not attached in preview
    res.json({
      message: 'Reset link prepared (development preview — email service not configured).',
      devResetToken: token,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/reset-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!token || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid reset token and password (6+ characters) are required.' });
      return;
    }
    const entry = resetTokens.get(token);
    if (!entry || entry.expiresAt < Date.now()) {
      resetTokens.delete(token);
      res.status(400).json({ error: 'Reset token is invalid or has expired.' });
      return;
    }
    const user = await findUserById(entry.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await updateUserRecord(user.id, { passwordHash });
    resetTokens.delete(token);
    res.json({ message: 'Your password has been updated. Please sign in.' });
  } catch (err) {
    next(err);
  }
});

// ---------- Categories ----------
app.get('/api/categories', (_req: Request, res: Response) => {
  const store = loadStore();
  const counts = store.products.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {});
  const categories = store.categories.map((cat) => ({
    ...cat,
    productCount: counts[cat.slug] || 0,
  }));
  res.json({ categories });
});

app.post('/api/categories', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const bannerSubtitle = typeof req.body?.bannerSubtitle === 'string' ? req.body.bannerSubtitle.trim() : description;
  const image = isSafeImageUrl(req.body?.image)
    ? req.body.image.trim()
    : '/src/assets/images/category_home_decor_1798204107609.jpg';

  if (name.length < 2) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(name);
  if (store.categories.some((c) => c.slug === slug)) {
    res.status(409).json({ error: 'A category with this name already exists.' });
    return;
  }
  const category = {
    id: `cat-${crypto.randomUUID().slice(0, 6)}`,
    name,
    slug,
    description,
    bannerSubtitle,
    image,
    featured: Boolean(req.body?.featured),
  };
  store.categories.push(category);
  saveStore(store);
  res.status(201).json({ category });
});

app.put('/api/categories/:id', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const idx = store.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const existing = store.categories[idx];
  const name = typeof req.body?.name === 'string' && req.body.name.trim().length >= 2
    ? req.body.name.trim()
    : existing.name;
  const updated = {
    ...existing,
    name,
    description: typeof req.body?.description === 'string' ? req.body.description.trim() : existing.description,
    bannerSubtitle: typeof req.body?.bannerSubtitle === 'string' ? req.body.bannerSubtitle.trim() : existing.bannerSubtitle,
    image: isSafeImageUrl(req.body?.image) ? req.body.image.trim() : existing.image,
    featured: typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
  };
  store.categories[idx] = updated;
  saveStore(store);
  res.json({ category: updated });
});

app.delete('/api/categories/:id', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const idx = store.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const [removed] = store.categories.splice(idx, 1);
  saveStore(store);
  res.json({ message: 'Category deleted.', category: removed });
});

// ---------- Products & Reviews ----------
app.get('/api/products', (req: Request, res: Response) => {
  const store = loadStore();
  let list = [...store.products];

  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
  const gift = typeof req.query.gift === 'string' ? req.query.gift.trim().toLowerCase() : '';
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  const minRating = Number(req.query.minRating);
  const inStockOnly = req.query.inStock === 'true';
  const discountedOnly = req.query.discounted === 'true';
  const featuredOnly = req.query.featured === 'true';
  const bestSellerOnly = req.query.bestSeller === 'true';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popular';

  if (search) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        p.categoryName.toLowerCase().includes(search)
    );
  }
  if (category && category !== 'all') {
    list = list.filter((p) => p.category === category);
  }
  if (gift && gift !== 'all') {
    list = list.filter((p) => {
      const effectivePrice = p.discountPrice ?? p.price;
      if (gift === 'under-500') return effectivePrice <= 500;
      if (gift === 'under-1000') return effectivePrice <= 1000;
      if (gift === 'premium') return effectivePrice >= 2500 || p.giftTags?.includes('premium');
      return p.giftTags?.includes(gift as 'him' | 'her' | 'kids');
    });
  }
  if (!Number.isNaN(minPrice) && minPrice > 0) {
    list = list.filter((p) => (p.discountPrice ?? p.price) >= minPrice);
  }
  if (!Number.isNaN(maxPrice) && maxPrice > 0) {
    list = list.filter((p) => (p.discountPrice ?? p.price) <= maxPrice);
  }
  if (!Number.isNaN(minRating) && minRating > 0) {
    list = list.filter((p) => p.rating >= minRating);
  }
  if (inStockOnly) {
    list = list.filter((p) => p.stock > 0);
  }
  if (discountedOnly) {
    list = list.filter((p) => typeof p.discountPrice === 'number' && p.discountPrice < p.price);
  }
  if (featuredOnly) {
    list = list.filter((p) => p.featured);
  }
  if (bestSellerOnly) {
    list = list.filter((p) => p.bestSeller);
  }

  switch (sort) {
    case 'price-asc':
      list.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
      break;
    case 'price-desc':
      list.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
      break;
    case 'newest':
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating);
      break;
    default:
      list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || b.reviewCount - a.reviewCount);
      break;
  }

  res.json({ products: list, total: list.length });
});

app.get('/api/products/:id', (req: Request, res: Response) => {
  const store = loadStore();
  const product = store.products.find((p) => p.id === req.params.id || p.slug === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const reviews = store.reviews
    .filter((r) => r.productId === product.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const related = store.products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);
  res.json({ product, reviews, related });
});

app.post('/api/products/:id/reviews', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const user = req.auth?.userId ? await findUserById(req.auth.userId) : null;
    const rating = Number(req.body?.rating);
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : 'India';

  if (Number.isNaN(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Please select a rating between 1 and 5.' });
    return;
  }
  if (comment.length < 5) {
    res.status(400).json({ error: 'Please write a short review comment.' });
    return;
  }

  const review: Review = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    productId: product.id,
    userId: user?.id,
    userName: user?.name || 'Customer',
    location: location || 'India',
    rating: Math.round(rating),
    title: title || 'Verified review',
    comment,
    isSample: false,
    createdAt: new Date().toISOString(),
  };
  store.reviews.push(review);
  product.reviewCount += 1;
  const allProductReviews = store.reviews.filter((r) => r.productId === product.id);
  const avg = allProductReviews.reduce((acc, r) => acc + r.rating, 0) / allProductReviews.length;
  product.rating = Number(avg.toFixed(1));
    saveStore(store);
    res.status(201).json({ review, product });
  } catch (err) {
    next(err);
  }
});

app.post('/api/products', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const categorySlug = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
  const price = Number(req.body?.price);
  const discountPriceRaw = req.body?.discountPrice;
  const discountPrice = discountPriceRaw !== undefined && discountPriceRaw !== '' && discountPriceRaw !== null
    ? Number(discountPriceRaw)
    : undefined;
  const stock = Number(req.body?.stock);
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

  if (name.length < 2) {
    res.status(400).json({ error: 'Product name is required.' });
    return;
  }
  const cat = store.categories.find((c) => c.slug === categorySlug);
  if (!cat) {
    res.status(400).json({ error: 'Please select a valid category.' });
    return;
  }
  if (Number.isNaN(price) || price <= 0) {
    res.status(400).json({ error: 'Please enter a valid price in INR.' });
    return;
  }
  if (discountPrice !== undefined && (Number.isNaN(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
    res.status(400).json({ error: 'Discount price must be greater than 0 and lower than the regular price.' });
    return;
  }
  if (Number.isNaN(stock) || stock < 0) {
    res.status(400).json({ error: 'Please enter a valid stock quantity.' });
    return;
  }

  const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
  const validImages = rawImages.filter((u: unknown) => isSafeImageUrl(u)) as string[];
  const images = validImages.length > 0 ? validImages : [cat.image];

  const product: Product = {
    id: `prod-${crypto.randomUUID().slice(0, 6)}`,
    name,
    slug: `${slugify(name)}-${crypto.randomUUID().slice(0, 4)}`,
    category: cat.slug,
    categoryName: cat.name,
    price: Math.round(price),
    discountPrice: discountPrice !== undefined ? Math.round(discountPrice) : undefined,
    description: description || `Curated ${cat.name.toLowerCase()} piece from Santa's Catalogue.`,
    images,
    stock: Math.round(stock),
    rating: 4.8,
    reviewCount: 0,
    specifications: Array.isArray(req.body?.specifications)
      ? req.body.specifications.filter(
          (s: unknown) =>
            typeof s === 'object' && s !== null && 'label' in s && 'value' in s
        )
      : [],
    featured: Boolean(req.body?.featured),
    bestSeller: Boolean(req.body?.bestSeller),
    giftTags: Array.isArray(req.body?.giftTags) ? req.body.giftTags : [],
    createdAt: new Date().toISOString(),
  };

  store.products.unshift(product);
  saveStore(store);
  res.status(201).json({ product });
});

app.put('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = store.products[idx];
  const categorySlug = typeof req.body?.category === 'string' ? req.body.category.trim() : existing.category;
  const cat = store.categories.find((c) => c.slug === categorySlug);

  const price = req.body?.price !== undefined ? Number(req.body.price) : existing.price;
  const discountPrice = req.body?.discountPrice === '' || req.body?.discountPrice === null
    ? undefined
    : req.body?.discountPrice !== undefined
      ? Number(req.body.discountPrice)
      : existing.discountPrice;
  const stock = req.body?.stock !== undefined ? Number(req.body.stock) : existing.stock;

  if (Number.isNaN(price) || price <= 0) {
    res.status(400).json({ error: 'Price must be positive.' });
    return;
  }
  if (discountPrice !== undefined && (Number.isNaN(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
    res.status(400).json({ error: 'Discount price must be below regular price.' });
    return;
  }
  if (Number.isNaN(stock) || stock < 0) {
    res.status(400).json({ error: 'Stock cannot be negative.' });
    return;
  }

  let images = existing.images;
  if (Array.isArray(req.body?.images)) {
    const valid = req.body.images.filter((u: unknown) => isSafeImageUrl(u)) as string[];
    if (valid.length > 0) images = valid;
  }

  const updated: Product = {
    ...existing,
    name: typeof req.body?.name === 'string' && req.body.name.trim().length >= 2 ? req.body.name.trim() : existing.name,
    category: cat ? cat.slug : existing.category,
    categoryName: cat ? cat.name : existing.categoryName,
    price: Math.round(price),
    discountPrice: discountPrice !== undefined ? Math.round(discountPrice) : undefined,
    description: typeof req.body?.description === 'string' ? req.body.description.trim() : existing.description,
    images,
    stock: Math.round(stock),
    specifications: Array.isArray(req.body?.specifications) ? req.body.specifications : existing.specifications,
    featured: typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
    bestSeller: typeof req.body?.bestSeller === 'boolean' ? req.body.bestSeller : existing.bestSeller,
    giftTags: Array.isArray(req.body?.giftTags) ? req.body.giftTags : existing.giftTags,
  };

  store.products[idx] = updated;
  saveStore(store);
  res.json({ product: updated });
});

app.delete('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const [removed] = store.products.splice(idx, 1);
  saveStore(store);
  res.json({ message: 'Product removed.', product: removed });
});

// ---------- Coupons ----------
app.get('/api/coupons/active', (_req: Request, res: Response) => {
  const store = loadStore();
  const now = Date.now();
  const active = store.coupons.filter(
    (c) => c.active && new Date(c.validUntil + 'T23:59:59Z').getTime() >= now
  );
  res.json({ coupons: active });
});

app.post('/api/coupons/validate', (req: Request, res: Response) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const subtotal = Number(req.body?.subtotal);
  if (!code || Number.isNaN(subtotal) || subtotal < 0) {
    res.status(400).json({ error: 'Please provide a valid coupon code.' });
    return;
  }
  const store = loadStore();
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === code);
  if (!coupon || !coupon.active) {
    res.status(404).json({ error: 'Coupon code not found or inactive.' });
    return;
  }
  if (new Date(coupon.validUntil + 'T23:59:59Z').getTime() < Date.now()) {
    res.status(400).json({ error: 'This coupon has expired.' });
    return;
  }
  if (subtotal < coupon.minOrderValue) {
    res.status(400).json({
      error: `Add ₹${(coupon.minOrderValue - subtotal).toLocaleString('en-IN')} more to use ${coupon.code}.`,
    });
    return;
  }
  const discount = computeCouponDiscount(coupon, subtotal);
  res.json({ coupon, discount });
});

app.get('/api/coupons', requireAdmin, (_req: Request, res: Response) => {
  const store = loadStore();
  res.json({ coupons: store.coupons });
});

app.post('/api/coupons', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const discountType = req.body?.discountType === 'flat' ? 'flat' : 'percent';
  const discountValue = Number(req.body?.discountValue);
  const minOrderValue = Number(req.body?.minOrderValue) || 0;
  const maxDiscount = req.body?.maxDiscount ? Number(req.body.maxDiscount) : undefined;
  const validUntil = typeof req.body?.validUntil === 'string' ? req.body.validUntil.trim() : '2026-12-31';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

  if (code.length < 3 || !/^[A-Z0-9_-]+$/.test(code)) {
    res.status(400).json({ error: 'Coupon code must be 3+ uppercase alphanumeric characters.' });
    return;
  }
  if (Number.isNaN(discountValue) || discountValue <= 0) {
    res.status(400).json({ error: 'Enter a valid discount value.' });
    return;
  }
  if (discountType === 'percent' && discountValue > 80) {
    res.status(400).json({ error: 'Percentage discount cannot exceed 80%.' });
    return;
  }
  if (store.coupons.some((c) => c.code.toUpperCase() === code)) {
    res.status(409).json({ error: 'Coupon code already exists.' });
    return;
  }

  const coupon: Coupon = {
    id: `cpn-${crypto.randomUUID().slice(0, 6)}`,
    code,
    description: description || `Save ${discountType === 'percent' ? `${discountValue}%` : `₹${discountValue}`} on qualifying orders.`,
    discountType,
    discountValue: Math.round(discountValue),
    minOrderValue: Math.max(0, Math.round(minOrderValue)),
    maxDiscount: maxDiscount && maxDiscount > 0 ? Math.round(maxDiscount) : undefined,
    validUntil,
    active: true,
    usageCount: 0,
  };
  store.coupons.unshift(coupon);
  saveStore(store);
  res.status(201).json({ coupon });
});

app.delete('/api/coupons/:id', requireAdmin, (req: Request, res: Response) => {
  const store = loadStore();
  const idx = store.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  store.coupons.splice(idx, 1);
  saveStore(store);
  res.json({ message: 'Coupon deleted.' });
});

// ---------- Orders & Payments ----------
app.post('/api/orders', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
  const store = loadStore();
  const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
  const customerEmail = typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim().toLowerCase() : '';
  const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim() : '';
  const addr = req.body?.shippingAddress || {};
  const line1 = typeof addr.line1 === 'string' ? addr.line1.trim() : '';
  const line2 = typeof addr.line2 === 'string' ? addr.line2.trim() : '';
  const city = typeof addr.city === 'string' ? addr.city.trim() : '';
  const state = typeof addr.state === 'string' ? addr.state.trim() : '';
  const pincode = typeof addr.pincode === 'string' ? addr.pincode.trim() : '';
  const deliveryMethod = ['standard', 'express', 'gift-wrap'].includes(req.body?.deliveryMethod)
    ? req.body.deliveryMethod
    : 'standard';
  const paymentMethod = req.body?.paymentMethod === 'cod' ? 'cod' : 'razorpay';
  const requestedCoupon = typeof req.body?.couponCode === 'string' ? req.body.couponCode.trim().toUpperCase() : '';
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

  if (customerName.length < 2) {
    res.status(400).json({ error: 'Please enter the recipient name.' });
    return;
  }
  if (!isValidEmail(customerEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!/^[6-9]\d{9}$/.test(customerPhone.replace(/\D/g, '').slice(-10))) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian phone number.' });
    return;
  }
  if (!line1 || !city || !state || !/^\d{6}$/.test(pincode)) {
    res.status(400).json({ error: 'Please enter a complete shipping address with a 6-digit PIN code.' });
    return;
  }
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  // Recompute prices strictly on server from product catalog
  const orderItems: OrderItem[] = [];
  for (const item of rawItems) {
    const product = store.products.find((p) => p.id === item?.productId);
    const qty = Number(item?.quantity);
    if (!product || Number.isNaN(qty) || qty < 1 || !Number.isInteger(qty)) {
      res.status(400).json({ error: 'One or more cart items are invalid.' });
      return;
    }
    if (product.stock < qty) {
      res.status(400).json({ error: `Only ${product.stock} left in stock for ${product.name}.` });
      return;
    }
    orderItems.push({
      productId: product.id,
      name: product.name,
      image: product.images[0],
      price: product.discountPrice ?? product.price,
      quantity: qty,
    });
  }

  const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  let discount = 0;
  let appliedCoupon: Coupon | undefined;
  if (requestedCoupon) {
    appliedCoupon = store.coupons.find((c) => c.code.toUpperCase() === requestedCoupon);
    if (appliedCoupon) {
      discount = computeCouponDiscount(appliedCoupon, subtotal);
    }
  }
  const deliveryCharge = computeDeliveryCharge(deliveryMethod, Math.max(0, subtotal - discount));
  const total = Math.max(0, subtotal - discount + deliveryCharge);

  // Deduct stock atomically
  for (const oi of orderItems) {
    const product = store.products.find((p) => p.id === oi.productId);
    if (product) product.stock = Math.max(0, product.stock - oi.quantity);
  }
  if (appliedCoupon && discount > 0) {
    appliedCoupon.usageCount += 1;
  }

  const nowIso = new Date().toISOString();
  const maxOrderSeq = store.orders.reduce((max, o) => {
    const match = /^SC-2026-(\d+)$/.exec(o.orderNumber);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 1005);
  const orderNum = `SC-2026-${maxOrderSeq + 1}`;
  const rzConfig = getRazorpayConfig();

  const order: Order = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    orderNumber: orderNum,
    userId: req.auth?.userId,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress: { line1, line2, city, state, pincode },
    deliveryMethod,
    items: orderItems,
    subtotal,
    couponCode: appliedCoupon && discount > 0 ? appliedCoupon.code : undefined,
    discount,
    deliveryCharge,
    total,
    paymentMethod,
    paymentMode: paymentMethod === 'cod' ? 'cod' : rzConfig ? 'live' : 'test',
    paymentStatus: 'pending',
    status: paymentMethod === 'cod' ? 'Confirmed' : 'Pending',
    statusHistory: [
      {
        status: paymentMethod === 'cod' ? 'Confirmed' : 'Pending',
        note: paymentMethod === 'cod' ? 'Cash on Delivery order confirmed' : 'Awaiting payment verification',
        timestamp: nowIso,
      },
    ],
    createdAt: nowIso,
  };

  store.orders.unshift(order);
  const touchedProductIds = new Set(orderItems.map((oi) => oi.productId));
  const updatedProducts = store.products.filter((p) => touchedProductIds.has(p.id));
  const updatedCoupon = appliedCoupon && discount > 0 ? appliedCoupon : undefined;

  await persistOrderBundleToMongo(order, updatedProducts, updatedCoupon);
  saveStore(store);

  res.status(201).json({ order, savedToMongo: getMongoStatus().connected });
  } catch (err) {
    next(err);
  }
});

app.post('/api/payments/create-order', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId : '';
    const store = loadStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.userId !== req.auth?.userId && req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'You are not authorized to pay for this order.' });
      return;
    }

    const rz = getRazorpayConfig();
    if (rz) {
      const auth = Buffer.from(`${rz.keyId}:${rz.keySecret}`).toString('base64');
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: order.total * 100,
          currency: 'INR',
          receipt: order.orderNumber,
        }),
      });
      if (!r.ok) {
        res.status(502).json({ error: 'Could not initialize Razorpay order. Check credentials.' });
        return;
      }
      const data = await r.json();
      res.json({
        mode: 'live',
        keyId: rz.keyId,
        razorpayOrderId: data.id,
        amount: data.amount,
        currency: data.currency,
        orderNumber: order.orderNumber,
      });
      return;
    }

    // Clearly labelled test payment flow signed with server-only HMAC secret
    const testOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    const testSignatureToken = crypto
      .createHmac('sha256', TEST_PAYMENT_SECRET)
      .update(`${order.id}|${testOrderId}|${order.total}`)
      .digest('hex');

    res.json({
      mode: 'test',
      keyId: 'test_mode',
      razorpayOrderId: testOrderId,
      testSignatureToken,
      amount: order.total * 100,
      currency: 'INR',
      orderNumber: order.orderNumber,
      note: 'Test payment mode active (no real payment is charged).',
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/payments/verify', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
  const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId : '';
  const razorpayOrderId = typeof req.body?.razorpayOrderId === 'string' ? req.body.razorpayOrderId : '';
  const razorpayPaymentId = typeof req.body?.razorpayPaymentId === 'string' ? req.body.razorpayPaymentId : '';
  const razorpaySignature = typeof req.body?.razorpaySignature === 'string' ? req.body.razorpaySignature : '';

  const store = loadStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.userId !== req.auth?.userId && req.auth?.role !== 'admin') {
    res.status(403).json({ error: 'You are not authorized to verify this order.' });
    return;
  }
  if (order.paymentStatus === 'paid') {
    res.json({ verified: true, order });
    return;
  }

  const rz = getRazorpayConfig();
  if (rz && order.paymentMode === 'live') {
    const expected = crypto
      .createHmac('sha256', rz.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    const a = Buffer.from(expected, 'utf-8');
    const b = Buffer.from(razorpaySignature, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      order.paymentStatus = 'failed';
      await persistOrderToMongo(order);
      saveStore(store);
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }
  } else {
    // Verify server-issued HMAC token in test mode
    const expected = crypto
      .createHmac('sha256', TEST_PAYMENT_SECRET)
      .update(`${order.id}|${razorpayOrderId}|${order.total}`)
      .digest('hex');
    const a = Buffer.from(expected, 'utf-8');
    const b = Buffer.from(razorpaySignature, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      order.paymentStatus = 'failed';
      await persistOrderToMongo(order);
      saveStore(store);
      res.status(400).json({ error: 'Test payment verification token mismatch.' });
      return;
    }
  }

  order.paymentStatus = 'paid';
  order.paymentReference = razorpayPaymentId || `TEST-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  order.status = 'Confirmed';
  order.statusHistory.push({
    status: 'Confirmed',
    note: order.paymentMode === 'live' ? 'Razorpay payment verified' : 'Test payment verified (development mode)',
    timestamp: new Date().toISOString(),
  });
  await persistOrderToMongo(order);
  saveStore(store);

  res.json({ verified: true, order, savedToMongo: getMongoStatus().connected });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders/my-orders', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const orders = await loadOrdersFromMongo();
    const mine = orders.filter(
      (o) => o.userId === req.auth?.userId || o.customerEmail.toLowerCase() === req.auth?.email.toLowerCase()
    );
    res.json({ orders: mine });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders/track/:orderNumber', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const num = req.params.orderNumber.trim().toUpperCase();
    const orders = await loadOrdersFromMongo();
    const order = orders.find((o) => o.orderNumber.toUpperCase() === num);
    if (!order) {
      res.status(404).json({ error: 'No order found with that order number.' });
      return;
    }
    // Return sanitized tracking summary without full street address for public lookup
    res.json({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        deliveryMethod: order.deliveryMethod,
        items: order.items,
        subtotal: order.subtotal,
        discount: order.discount,
        couponCode: order.couponCode,
        deliveryCharge: order.deliveryCharge,
        total: order.total,
        paymentMethod: order.paymentMethod,
        paymentMode: order.paymentMode,
        paymentStatus: order.paymentStatus,
        paymentReference: order.paymentReference,
        status: order.status,
        statusHistory: order.statusHistory,
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await loadOrdersFromMongo();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders/:id', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const orders = await loadOrdersFromMongo();
    const order = orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const isOwner = order.userId === req.auth?.userId || order.customerEmail.toLowerCase() === req.auth?.email.toLowerCase();
    if (!isOwner && req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to view this order.' });
      return;
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

app.put('/api/orders/:id/status', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = loadStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const status = req.body?.status as OrderStatus;
    if (!VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const note = typeof req.body?.note === 'string' && req.body.note.trim()
      ? req.body.note.trim()
      : `Status updated to ${status}`;
    order.status = status;
    order.statusHistory.push({
      status,
      note,
      timestamp: new Date().toISOString(),
    });
    if (status === 'Delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
    }
    await persistOrderToMongo(order);
    saveStore(store);
    res.json({ order, savedToMongo: getMongoStatus().connected });
  } catch (err) {
    next(err);
  }
});

// ---------- Users ----------
app.get('/api/users/login-history', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sessions = await listLoginActivity(50);
    res.json({ sessions, mongo: getMongoStatus() });
  } catch (err) {
    next(err);
  }
});

app.get('/api/users', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const store = loadStore();
    const rawUsers = await listAllUsers();
    const users = rawUsers.map((u) => {
      const userOrders = store.orders.filter(
        (o) => o.userId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
      );
      return {
        ...toPublicUser(u),
        orderCount: userOrders.length,
        totalSpent: userOrders.reduce((s, o) => s + o.total, 0),
      };
    });
    res.json({ users, mongo: getMongoStatus() });
  } catch (err) {
    next(err);
  }
});

app.get('/api/users/:id', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    if (req.auth?.userId !== req.params.id && req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const user = await findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
});

app.put('/api/users/:id', requireAuth, async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    if (req.auth?.userId !== req.params.id && req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const patch: Partial<Pick<User, 'name' | 'phone' | 'address'>> = {};
    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      patch.name = req.body.name.trim();
    }
    if (typeof req.body?.phone === 'string') {
      patch.phone = req.body.phone.trim();
    }
    if (req.body?.address && typeof req.body.address === 'object') {
      patch.address = {
        line1: String(req.body.address.line1 || '').trim(),
        line2: String(req.body.address.line2 || '').trim(),
        city: String(req.body.address.city || '').trim(),
        state: String(req.body.address.state || '').trim(),
        pincode: String(req.body.address.pincode || '').trim(),
      };
    }
    const updated = await updateUserRecord(req.params.id, patch);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(updated) });
  } catch (err) {
    next(err);
  }
});

// ---------- Admin Analytics ----------
app.get('/api/analytics/dashboard', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const store = loadStore();
    const allUsers = await listAllUsers();
    const nonCancelled = store.orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = store.orders.length;
    const totalProducts = store.products.length;
    const totalCustomers = new Set([
      ...allUsers.filter((u) => u.role === 'customer').map((u) => u.email.toLowerCase()),
      ...store.orders.map((o) => o.customerEmail.toLowerCase()),
    ]).size;

  const statusOverview = VALID_ORDER_STATUSES.map((status) => ({
    status,
    count: store.orders.filter((o) => o.status === status).length,
  })).filter((entry) => entry.count > 0);

  const productSales = new Map<string, { productId: string; name: string; image: string; units: number; revenue: number }>();
  for (const order of nonCancelled) {
    for (const item of order.items) {
      const prev = productSales.get(item.productId) || {
        productId: item.productId,
        name: item.name,
        image: item.image,
        units: 0,
        revenue: 0,
      };
      prev.units += item.quantity;
      prev.revenue += item.price * item.quantity;
      productSales.set(item.productId, prev);
    }
  }
  const bestSellers = Array.from(productSales.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const lowStock = store.products
    .filter((p) => p.stock <= 10)
    .sort((a, b) => a.stock - b.stock);

  const categoryRevenue = store.categories.map((cat) => {
    let revenue = 0;
    for (const order of nonCancelled) {
      for (const item of order.items) {
        const prod = store.products.find((p) => p.id === item.productId);
        if (prod?.category === cat.slug) {
          revenue += item.price * item.quantity;
        }
      }
    }
    return { category: cat.name, revenue };
  }).filter((c) => c.revenue > 0);

  // Weekly sales series derived from actual order timestamps
  const salesByDate = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const order of nonCancelled) {
    const label = order.createdAt.slice(0, 10);
    const prev = salesByDate.get(label) || { date: label, revenue: 0, orders: 0 };
    prev.revenue += order.total;
    prev.orders += 1;
    salesByDate.set(label, prev);
  }
  const salesTrend = Array.from(salesByDate.values()).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      metrics: { totalRevenue, totalOrders, totalCustomers, totalProducts },
      recentOrders: store.orders.slice(0, 6),
      bestSellers,
      lowStock,
      statusOverview,
      categoryRevenue,
      salesTrend,
    });
  } catch (err) {
    next(err);
  }
});

// ---------- Newsletter ----------
app.post('/api/newsletter', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const store = loadStore();
  if (store.newsletter.some((n) => n.email === email)) {
    res.json({ message: 'You are already subscribed to our Christmas letters.' });
    return;
  }
  store.newsletter.push({
    id: `nl-${crypto.randomUUID().slice(0, 6)}`,
    email,
    createdAt: new Date().toISOString(),
  });
  saveStore(store);
  res.status(201).json({ message: 'Thank you for subscribing to Santa’s Catalogue updates.' });
});

// API 404 fallback
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[server error]', err.message);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

async function startServer() {
  loadStore();
  const connected = await connectMongo();
  if (connected) {
    await hydrateStoreFromMongo();
  }
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Santa's Catalogue server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
