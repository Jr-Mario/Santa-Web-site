import mongoose from 'mongoose';

let lastError: string | null = null;
let connectionPromise: Promise<boolean> | null = null;

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getMongoStatus(): {
  configured: boolean;
  connected: boolean;
  databaseName: string | null;
  error: string | null;
} {
  const configured = Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
  const connected = isMongoConnected();
  return {
    configured,
    connected,
    databaseName: connected ? mongoose.connection.name || null : null,
    error: connected ? null : lastError,
  };
}

function resolveDbName(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) return 'santas_catalogue';
  if (trimmed.includes('://') || trimmed.includes('mongodb.net') || trimmed.includes('@')) {
    return 'santas_catalogue';
  }
  const cleaned = trimmed
    .replace(/[/\\."$*<>:|?\s]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 38);
  return cleaned || 'santas_catalogue';
}

export async function connectMongo(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    lastError = null;
    return false;
  }

  if (isMongoConnected()) {
    return true;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const dbName = resolveDbName(process.env.MONGODB_DB_NAME);

  connectionPromise = mongoose
    .connect(uri, {
      dbName,
      family: 4,
      serverSelectionTimeoutMS: 8000,
    })
    .then(() => {
      lastError = null;
      console.log(`[mongodb] Connected to database "${mongoose.connection.name}"`);
      return true;
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unable to connect to MongoDB.';
      lastError = message;
      console.error('[mongodb] Connection failed:', message);
      return false;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}
