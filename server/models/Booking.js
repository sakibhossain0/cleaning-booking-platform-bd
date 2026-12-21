import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import {
  addressSchema,
  BD_MOBILE,
  DEFAULT_LANGUAGE,
  EMAIL,
  FREQUENCIES,
  GENDER_PREFERENCES,
  LANGUAGES,
  money,
  PAYMENT_METHODS,
  PROPERTY_TYPES,
  TIMEZONE,
} from './shared.js';

const { Schema } = mongoose;

export const BOOKING_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'];
export const PAYMENT_STATUSES = ['unpaid', 'pending', 'paid', 'partially_refunded', 'refunded', 'failed'];
// Bookings in these states take up a cleaner's time.
export const ACTIVE_STATUSES = ['pending', 'confirmed', 'in_progress'];

// Snapshots: names and prices are copied at booking time, so later edits to a service,
// an add-on or the price list never change what the customer agreed to pay.
const bookedAddonSchema = new Schema(
  {
    addon: { type: Schema.Types.ObjectId, ref: 'Addon', required: true },
    name: { type: String, required: true },
    priceType: { type: String, enum: ['fixed', 'per_hour', 'per_unit'], required: true },
    unitPrice: money({ required: true }),
    quantity: { type: Number, min: 1, default: 1 },
    total: money({ required: true }),
    extraMinutes: { type: Number, min: 0, default: 0 },
  },
  { _id: false },
);

const bookedUnitSchema = new Schema(
  {
    code: { type: String, required: true }, // matches Service.unitOptions.code
    label: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: money({ required: true }),
  },
  { _id: false },
);

const statusChangeSchema = new Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: 'User' }, // empty = customer or system
    note: { type: String, maxlength: 300 },
  },
  { _id: false },
);

const bookingSchema = new Schema(
  {
    reference: { type: String, unique: true }, // 'BK-7KQ2-9MX4', generated on save
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 100 },
      phone: { type: String, required: true, match: BD_MOBILE },
      email: { type: String, lowercase: true, trim: true, match: EMAIL }, // optional
    },
    language: { type: String, enum: LANGUAGES, default: DEFAULT_LANGUAGE }, // for SMS and emails
    timezone: { type: String, default: TIMEZONE },

    // Steps 1–2: where and what
    serviceArea: { type: Schema.Types.ObjectId, ref: 'ServiceArea', required: true },
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, required: true }, // snapshot
    pricingModel: { type: String, enum: ['hourly', 'fixed', 'per_unit'], required: true },
    frequency: { type: String, enum: FREQUENCIES, default: 'once' },
    series: { type: Schema.Types.ObjectId, ref: 'Booking' }, // first visit of a recurring plan

    // Step 3: property
    property: {
      type: { type: String, enum: PROPERTY_TYPES, required: true },
      sizeCode: { type: String, trim: true }, // '3bed', 'upto-1000sqft'
      bedrooms: { type: Number, min: 0 },
      bathrooms: { type: Number, min: 0 },
      areaSqft: { type: Number, min: 0 }, // floor area in square feet
      floor: { type: Number, min: 0 }, // 0 = ground floor
      hasLift: { type: Boolean, default: true }, // the team carries equipment up
    },

    // Steps 4–5: team, duration and time
    cleanersCount: { type: Number, required: true, min: 1, max: 10 },
    durationHours: { type: Number, required: true, min: 0.5, max: 24 }, // time on site
    units: [bookedUnitSchema], // per-unit services only
    startAt: { type: Date, required: true }, // UTC; shown in Dhaka time
    endAt: { type: Date, required: true }, // startAt + duration + add-on minutes

    // Step 6: extras and preferences
    addons: [bookedAddonSchema],
    specialRequests: { type: String, trim: true, maxlength: 1000 },
    preferredCleaner: { type: Schema.Types.ObjectId, ref: 'Cleaner' }, // "same cleaner as last time"
    cleanerGender: { type: String, enum: GENDER_PREFERENCES, default: 'any' }, // "female cleaners only"

    // Step 7: address and access
    address: { type: addressSchema, required: true },
    accessNotes: { type: String, trim: true, maxlength: 500 }, // what to tell the guard, parking

    // Price: always recalculated on the server from the database, never trusted from the browser.
    promotion: { type: Schema.Types.ObjectId, ref: 'Promotion' },
    promoCode: { type: String, uppercase: true, trim: true },
    price: {
      currency: { type: String, default: 'BDT' },
      hourlyRate: money(),
      base: money({ required: true }),
      addonsTotal: money({ default: 0 }),
      travelFee: money({ default: 0 }),
      discount: money({ default: 0 }),
      adjustment: {
        type: Number,
        default: 0,
        validate: { validator: Number.isInteger, message: 'adjustment must be a whole number of Taka' },
      }, // set by an admin after the visit (extra time …); can be negative
      adjustmentReason: { type: String, trim: true },
      total: money({ required: true }),
      vatRate: { type: Number, min: 0, max: 1, default: 0.15 },
      vat: money({ default: 0 }), // VAT included in total
    },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },

    // Operations (admin)
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending' },
    holdExpiresAt: Date, // unpaid online booking: the slot is released after this time
    assignedCleaners: [{ type: Schema.Types.ObjectId, ref: 'Cleaner' }],
    statusHistory: [statusChangeSchema],
    cancellation: {
      at: Date,
      by: { type: Schema.Types.ObjectId, ref: 'User' },
      reason: { type: String, trim: true },
      refund: money(),
    },
    source: { type: String, enum: ['website', 'admin', 'phone', 'whatsapp', 'messenger'], default: 'website' },
    adminNotes: { type: String, maxlength: 2000 },
    completedAt: Date,
    reviewRequestedAt: Date,
  },
  { timestamps: true },
);

const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I to misread

function makeReference() {
  const chars = Array.from(randomBytes(8), (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join('');
  return `BK-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

bookingSchema.pre('validate', function bookingChecks() {
  if (!this.reference) this.reference = makeReference();
  if (this.startAt && this.endAt && this.endAt <= this.startAt) {
    this.invalidate('endAt', 'endAt must be later than startAt');
  }
  if (this.assignedCleaners.length > this.cleanersCount) {
    this.invalidate('assignedCleaners', 'More cleaners assigned than the booking needs');
  }
  if (this.pricingModel === 'per_unit' && this.units.length === 0) {
    this.invalidate('units', 'Per-unit services need at least one item');
  }
});

// Audit trail of status changes. Set doc.$locals.changedBy and doc.$locals.statusNote before save().
bookingSchema.pre('save', function recordStatus() {
  if (this.isNew || this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      by: this.$locals.changedBy,
      note: this.$locals.statusNote,
    });
    if (this.status === 'completed' && !this.completedAt) this.completedAt = new Date();
  }
});

/**
 * Active bookings that overlap startAt–endAt, with a travel buffer on both sides
 * (60 minutes in Dhaka traffic). With a cleanerId: only that cleaner's jobs (when the admin
 * assigns cleaners). With null: every job (when a customer books, to count the busy cleaners).
 */
bookingSchema.statics.findClashes = function findClashes(cleanerId, startAt, endAt, bufferMinutes = 0) {
  const buffer = bufferMinutes * 60 * 1000;
  const filter = {
    status: { $in: ACTIVE_STATUSES },
    startAt: { $lt: new Date(endAt.getTime() + buffer) },
    endAt: { $gt: new Date(startAt.getTime() - buffer) },
  };
  if (cleanerId) {
    filter.assignedCleaners = cleanerId;
  }
  return this.find(filter);
};

bookingSchema.index({ startAt: 1, status: 1 }); // upcoming / completed lists, calendar
bookingSchema.index({ assignedCleaners: 1, startAt: 1 }); // cleaner schedule and clash checks
bookingSchema.index({ customer: 1, startAt: -1 }); // "My bookings"
bookingSchema.index({ status: 1, holdExpiresAt: 1 }); // job that releases unpaid holds
bookingSchema.index({ series: 1, startAt: 1 }); // visits of a recurring plan
bookingSchema.index({ promotion: 1, customer: 1 }); // per-customer promo limits
bookingSchema.index({ serviceArea: 1, startAt: 1 }); // reports by area

export default mongoose.model('Booking', bookingSchema);
