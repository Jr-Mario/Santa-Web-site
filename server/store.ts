import fs from 'fs';
import path from 'path';
import type { AnyBulkWriteOperation, Model } from 'mongoose';
import {
  CategoryModel,
  CouponModel,
  NewsletterModel,
  OrderModel,
  ProductModel,
  ReviewModel,
} from './models/CatalogModels.ts';
import { isMongoConnected } from './mongo.ts';
import { createInitialStoreData } from './seedData.ts';
import type { Coupon, Order, Product, StoreData } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function ensureConfinement(targetPath: string): void {
  if (!targetPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe storage path');
  }
}

let cachedStore: StoreData | null = null;

export function loadStore(): StoreData {
  if (cachedStore) return cachedStore;

  ensureConfinement(STORE_PATH);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
        cachedStore = parsed;
        return cachedStore;
      }
    } catch {
      // Fallback to fresh seed if JSON is unreadable
    }
  }

  cachedStore = createInitialStoreData();
  writeLocalStore(cachedStore);
  return cachedStore;
}

function writeLocalStore(data: StoreData): void {
  ensureConfinement(STORE_PATH);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, 'store.tmp.json');
  ensureConfinement(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

async function replaceCollection<T extends { id: string }>(
  model: Model<T>,
  items: T[]
): Promise<void> {
  const ids = items.map((item) => item.id);
  if (items.length > 0) {
    const ops: AnyBulkWriteOperation<T>[] = items.map((item) => ({
      replaceOne: {
        filter: { id: item.id },
        replacement: item,
        upsert: true,
      },
    }));
    await model.bulkWrite(ops as Parameters<typeof model.bulkWrite>[0]);
  }
  await model.deleteMany(ids.length > 0 ? { id: { $nin: ids } } : {});
}

let syncInFlight: Promise<void> | null = null;
let syncQueued = false;

export function syncStoreToMongo(data: StoreData): void {
  if (!isMongoConnected()) return;
  if (syncInFlight) {
    syncQueued = true;
    return;
  }
  syncInFlight = Promise.all([
    replaceCollection(CategoryModel, data.categories),
    replaceCollection(ProductModel, data.products),
    replaceCollection(ReviewModel, data.reviews),
    replaceCollection(OrderModel, data.orders),
    replaceCollection(CouponModel, data.coupons),
    replaceCollection(NewsletterModel, data.newsletter),
  ])
    .then(() => undefined)
    .catch((err: unknown) => {
      console.error('[mongodb] Failed to sync store collections:', err instanceof Error ? err.message : err);
    })
    .finally(() => {
      syncInFlight = null;
      if (syncQueued && cachedStore && isMongoConnected()) {
        syncQueued = false;
        syncStoreToMongo(cachedStore);
      }
    });
}

export async function hydrateStoreFromMongo(): Promise<void> {
  if (!isMongoConnected()) return;
  const current = loadStore();

  const [catCount, prodCount] = await Promise.all([
    CategoryModel.countDocuments(),
    ProductModel.countDocuments(),
  ]);

  if (catCount === 0 && prodCount === 0) {
    // Seed initial catalogue data into empty MongoDB database once
    await Promise.all([
      replaceCollection(CategoryModel, current.categories),
      replaceCollection(ProductModel, current.products),
      replaceCollection(ReviewModel, current.reviews),
      replaceCollection(OrderModel, current.orders),
      replaceCollection(CouponModel, current.coupons),
      replaceCollection(NewsletterModel, current.newsletter),
    ]);
    console.log('[mongodb] Seeded initial Santa’s Catalogue collections.');
    return;
  }

  const [categories, products, reviews, orders, coupons, newsletter] = await Promise.all([
    CategoryModel.find({}).select('-_id -__v').lean(),
    ProductModel.find({}).select('-_id -__v').lean(),
    ReviewModel.find({}).select('-_id -__v').lean(),
    OrderModel.find({}).select('-_id -__v').lean(),
    CouponModel.find({}).select('-_id -__v').lean(),
    NewsletterModel.find({}).select('-_id -__v').lean(),
  ]);

  const seedData = createInitialStoreData();
  const seedProductById = new Map(seedData.products.map((p) => [p.id, p]));
  const seedCategoryById = new Map(seedData.categories.map((c) => [c.id, c]));

  let productsUpdated = false;
  const hydratedProducts: StoreData['products'] =
    products.length > 0
      ? (products as StoreData['products']).map((prod) => {
          const seed = seedProductById.get(prod.id);
          if (!seed) return prod;
          const primaryChanged = prod.images?.[0] !== seed.images[0];
          const missingInfo =
            !prod.sku ||
            !Array.isArray(prod.highlights) ||
            prod.highlights.length === 0 ||
            !prod.inTheBox ||
            !prod.careNote ||
            (prod.specifications?.length ?? 0) < seed.specifications.length;

          if (!primaryChanged && !missingInfo) return prod;
          productsUpdated = true;
          return {
            ...prod,
            images: seed.images,
            imageFocus: seed.imageFocus,
            description: seed.description,
            specifications: seed.specifications,
            sku: seed.sku,
            highlights: seed.highlights,
            inTheBox: seed.inTheBox,
            careNote: seed.careNote,
          };
        })
      : seedData.products;

  let categoriesUpdated = false;
  const hydratedCategories: StoreData['categories'] =
    categories.length > 0
      ? (categories as StoreData['categories']).map((cat) => {
          const seed = seedCategoryById.get(cat.id);
          if (!seed) return cat;
          if (cat.image === seed.image) return cat;
          categoriesUpdated = true;
          return { ...cat, image: seed.image };
        })
      : seedData.categories;

  cachedStore = {
    ...current,
    categories: hydratedCategories,
    products: hydratedProducts,
    reviews: reviews as StoreData['reviews'],
    orders: (orders as StoreData['orders']).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    coupons: coupons as StoreData['coupons'],
    newsletter: newsletter as StoreData['newsletter'],
  };
  writeLocalStore(cachedStore);

  if (productsUpdated) {
    await ProductModel.bulkWrite(
      hydratedProducts
        .filter((p) => seedProductById.has(p.id))
        .map((p) => ({
          updateOne: {
            filter: { id: p.id },
            update: {
              $set: {
                images: p.images,
                imageFocus: p.imageFocus,
                description: p.description,
                specifications: p.specifications,
                sku: p.sku,
                highlights: p.highlights,
                inTheBox: p.inTheBox,
                careNote: p.careNote,
              },
            },
          },
        })) as Parameters<typeof ProductModel.bulkWrite>[0]
    );
    console.log('[mongodb] Synced updated individual product photos & info to MongoDB.');
  }
  if (categoriesUpdated) {
    await CategoryModel.bulkWrite(
      hydratedCategories
        .filter((c) => seedCategoryById.has(c.id))
        .map((c) => ({
          updateOne: {
            filter: { id: c.id },
            update: { $set: { image: c.image } },
          },
        })) as Parameters<typeof CategoryModel.bulkWrite>[0]
    );
    console.log('[mongodb] Synced updated category banner images to MongoDB.');
  }

  console.log('[mongodb] Hydrated catalogue collections from MongoDB.');
}

export async function persistOrderToMongo(order: Order): Promise<void> {
  if (!isMongoConnected()) return;
  await OrderModel.replaceOne({ id: order.id }, order, { upsert: true });
}

export async function persistOrderBundleToMongo(
  order: Order,
  updatedProducts: Product[],
  updatedCoupon?: Coupon
): Promise<void> {
  if (!isMongoConnected()) return;
  const tasks: Promise<unknown>[] = [
    OrderModel.replaceOne({ id: order.id }, order, { upsert: true }),
  ];
  if (updatedProducts.length > 0) {
    tasks.push(
      ProductModel.bulkWrite(
        updatedProducts.map((p) => ({
          updateOne: {
            filter: { id: p.id },
            update: { $set: { stock: p.stock } },
          },
        })) as Parameters<typeof ProductModel.bulkWrite>[0]
      )
    );
  }
  if (updatedCoupon) {
    tasks.push(
      CouponModel.updateOne(
        { id: updatedCoupon.id },
        { $set: { usageCount: updatedCoupon.usageCount } }
      )
    );
  }
  await Promise.all(tasks);
}

export async function loadOrdersFromMongo(): Promise<Order[]> {
  const store = loadStore();
  if (!isMongoConnected()) return store.orders;
  const docs = (await OrderModel.find({}).select('-_id -__v').lean()) as Order[];
  docs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  store.orders = docs;
  return docs;
}

export function saveStore(data: StoreData): void {
  writeLocalStore(data);
  cachedStore = data;
  syncStoreToMongo(data);
}
