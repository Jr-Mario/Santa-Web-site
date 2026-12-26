import mongoose, { Schema, type Model } from 'mongoose';

export type SessionAction = 'register' | 'login' | 'admin-claim';

export interface LoginSessionDocument {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  action: SessionAction;
  ipAddress: string;
  userAgent: string;
  loggedInAt: Date;
}

const loginSessionSchema = new Schema<LoginSessionDocument>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    role: { type: String, enum: ['customer', 'admin'], required: true },
    action: { type: String, enum: ['register', 'login', 'admin-claim'], required: true },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '', maxlength: 400 },
    loggedInAt: { type: Date, default: () => new Date(), index: true },
  },
  {
    timestamps: false,
    collection: 'login_sessions',
  }
);

export const LoginSessionModel: Model<LoginSessionDocument> =
  (mongoose.models.LoginSession as Model<LoginSessionDocument>) ||
  mongoose.model<LoginSessionDocument>('LoginSession', loginSessionSchema);
