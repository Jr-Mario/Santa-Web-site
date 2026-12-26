import crypto from 'crypto';
import { LoginSessionModel, type SessionAction } from './models/LoginSession.ts';
import { UserModel, type UserDocument } from './models/User.ts';
import { isMongoConnected } from './mongo.ts';
import { loadStore, saveStore } from './store.ts';
import type { User } from './types.ts';

export interface LoginEventRecord {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  action: SessionAction;
  ipAddress: string;
  userAgent: string;
  loggedInAt: string;
}

function fromMongoUser(doc: UserDocument): User {
  return {
    id: doc.id,
    name: doc.name,
    email: doc.email,
    phone: doc.phone || '',
    passwordHash: doc.passwordHash,
    role: doc.role,
    address: doc.address?.line1
      ? {
          line1: doc.address.line1,
          line2: doc.address.line2,
          city: doc.address.city,
          state: doc.address.state,
          pincode: doc.address.pincode,
        }
      : undefined,
    lastLoginAt: doc.lastLoginAt ? new Date(doc.lastLoginAt).toISOString() : undefined,
    loginCount: doc.loginCount ?? 0,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.findOne({ email: normalized }).lean<UserDocument | null>();
    return doc ? fromMongoUser(doc) : null;
  }
  const store = loadStore();
  return store.users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(id: string): Promise<User | null> {
  const safeId = id.trim();
  if (isMongoConnected()) {
    const doc = await UserModel.findOne({ id: safeId }).lean<UserDocument | null>();
    return doc ? fromMongoUser(doc) : null;
  }
  const store = loadStore();
  return store.users.find((u) => u.id === safeId) || null;
}

export async function hasAnyAdminUser(): Promise<boolean> {
  if (isMongoConnected()) {
    const count = await UserModel.countDocuments({ role: 'admin' });
    return count > 0;
  }
  const store = loadStore();
  return store.users.some((u) => u.role === 'admin');
}

export async function listAllUsers(): Promise<User[]> {
  if (isMongoConnected()) {
    const docs = await UserModel.find({}).sort({ createdAt: -1 }).lean<UserDocument[]>();
    return docs.map(fromMongoUser);
  }
  const store = loadStore();
  return [...store.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createUserRecord(user: User): Promise<User> {
  if (isMongoConnected()) {
    const doc = await UserModel.create({
      id: user.id,
      name: user.name,
      email: user.email.toLowerCase(),
      phone: user.phone || '',
      passwordHash: user.passwordHash,
      role: user.role,
      address: user.address,
      lastLoginAt: user.lastLoginAt ? new Date(user.lastLoginAt) : new Date(),
      loginCount: user.loginCount ?? 1,
    });
    return fromMongoUser(doc.toObject() as UserDocument);
  }
  const store = loadStore();
  store.users.push({
    ...user,
    email: user.email.toLowerCase(),
    lastLoginAt: user.lastLoginAt || new Date().toISOString(),
    loginCount: user.loginCount ?? 1,
  });
  saveStore(store);
  return user;
}

export async function updateUserRecord(
  id: string,
  patch: Partial<Pick<User, 'name' | 'phone' | 'role' | 'passwordHash' | 'address' | 'lastLoginAt' | 'loginCount'>>
): Promise<User | null> {
  if (isMongoConnected()) {
    const update: Record<string, unknown> = {};
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.phone !== undefined) update.phone = patch.phone;
    if (patch.role !== undefined) update.role = patch.role;
    if (patch.passwordHash !== undefined) update.passwordHash = patch.passwordHash;
    if (patch.address !== undefined) update.address = patch.address;
    if (patch.lastLoginAt !== undefined) update.lastLoginAt = new Date(patch.lastLoginAt);
    if (patch.loginCount !== undefined) update.loginCount = patch.loginCount;

    const doc = await UserModel.findOneAndUpdate({ id }, { $set: update }, { new: true }).lean<UserDocument | null>();
    return doc ? fromMongoUser(doc) : null;
  }

  const store = loadStore();
  const user = store.users.find((u) => u.id === id);
  if (!user) return null;
  if (patch.name !== undefined) user.name = patch.name;
  if (patch.phone !== undefined) user.phone = patch.phone;
  if (patch.role !== undefined) user.role = patch.role;
  if (patch.passwordHash !== undefined) user.passwordHash = patch.passwordHash;
  if (patch.address !== undefined) user.address = patch.address;
  if (patch.lastLoginAt !== undefined) user.lastLoginAt = patch.lastLoginAt;
  if (patch.loginCount !== undefined) user.loginCount = patch.loginCount;
  saveStore(store);
  return user;
}

export async function recordLoginActivity(params: {
  user: User;
  action: SessionAction;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  const event: LoginEventRecord = {
    id: `ses-${crypto.randomUUID().slice(0, 10)}`,
    userId: params.user.id,
    name: params.user.name,
    email: params.user.email.toLowerCase(),
    role: params.user.role,
    action: params.action,
    ipAddress: (params.ipAddress || '').slice(0, 64),
    userAgent: (params.userAgent || '').slice(0, 400),
    loggedInAt: nowIso,
  };

  if (isMongoConnected()) {
    await Promise.all([
      LoginSessionModel.create({
        id: event.id,
        userId: event.userId,
        name: event.name,
        email: event.email,
        role: event.role,
        action: event.action,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        loggedInAt: new Date(nowIso),
      }),
      UserModel.updateOne(
        { id: params.user.id },
        {
          $set: { lastLoginAt: new Date(nowIso) },
          $inc: { loginCount: 1 },
        }
      ),
    ]);
    return;
  }

  const store = loadStore();
  if (!Array.isArray(store.loginSessions)) {
    store.loginSessions = [];
  }
  store.loginSessions.unshift(event);
  if (store.loginSessions.length > 200) {
    store.loginSessions = store.loginSessions.slice(0, 200);
  }
  const user = store.users.find((u) => u.id === params.user.id);
  if (user) {
    user.lastLoginAt = nowIso;
    user.loginCount = (user.loginCount ?? 0) + 1;
  }
  saveStore(store);
}

export async function listLoginActivity(limit = 30): Promise<LoginEventRecord[]> {
  if (isMongoConnected()) {
    const docs = await LoginSessionModel.find({})
      .sort({ loggedInAt: -1 })
      .limit(limit)
      .lean();
    return docs.map((d) => ({
      id: d.id,
      userId: d.userId,
      name: d.name,
      email: d.email,
      role: d.role,
      action: d.action,
      ipAddress: d.ipAddress || '',
      userAgent: d.userAgent || '',
      loggedInAt: new Date(d.loggedInAt).toISOString(),
    }));
  }
  const store = loadStore();
  return (store.loginSessions || []).slice(0, limit);
}
