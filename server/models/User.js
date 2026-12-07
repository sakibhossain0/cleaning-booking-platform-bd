import mongoose from 'mongoose';
import { addressSchema, BD_MOBILE, DEFAULT_LANGUAGE, EMAIL, LANGUAGES, money } from './shared.js';

const { Schema } = mongoose;

// Customers (guests included), admins and optional cleaner logins.
// In Bangladesh people sign in with their mobile number, so the phone is the identity
// and email is optional.
const userSchema = new Schema(
  {
    role: { type: String, enum: ['customer', 'admin', 'cleaner'], default: 'customer' },
    name: { type: String, required: true, trim: true, maxlength: 100 }, // full name as written
    phone: { type: String, required: true, unique: true, match: BD_MOBILE }, // +8801XXXXXXXXX
    phoneVerifiedAt: Date, // set when an SMS code is confirmed
    email: { type: String, lowercase: true, trim: true, match: EMAIL }, // optional
    // Guest checkout creates the user from the booking form (isGuest: true). Logging in later
    // with the same mobile number shows their bookings.
    isGuest: { type: Boolean, default: false },
    passwordHash: { type: String, select: false }, // bcrypt hash of the password, never the password itself
    otp: {
      codeHash: { type: String, select: false }, // hashed 6-digit SMS code
      expiresAt: { type: Date, select: false },
      attempts: { type: Number, min: 0, default: 0, select: false },
    },
    stripeCustomerId: { type: String, trim: true }, // cus_…, lets returning customers reuse a saved card
    bin: { type: String, trim: true, match: /^\d{9,13}$/ }, // VAT BIN of business customers, for invoices
    preferredLanguage: { type: String, enum: LANGUAGES, default: DEFAULT_LANGUAGE },
    addresses: [addressSchema],
    marketingConsentAt: Date, // agreed to offers by SMS or email; empty = no marketing
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    lastLoginAt: Date,
    adminNotes: { type: String, maxlength: 2000 }, // internal, never shown to the customer
    // Updated when bookings change, so the admin customer list needs no aggregation.
    stats: {
      bookings: { type: Number, min: 0, default: 0 },
      totalSpent: money({ default: 0 }),
      lastBookingAt: Date,
    },
    passwordReset: {
      tokenHash: { type: String, select: false },
      expiresAt: { type: Date, select: false },
    },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });
userSchema.index({ role: 1, createdAt: -1 }); // admin customer list

userSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.otp;
    delete ret.passwordReset;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
