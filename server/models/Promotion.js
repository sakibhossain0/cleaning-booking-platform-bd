import mongoose from 'mongoose';
import { FREQUENCIES, localized, money } from './shared.js';

const { Schema } = mongoose;

// Discounts and promotional offers. Coupons need a code at checkout;
// automatic offers apply by themselves when their conditions match.
const promotionSchema = new Schema(
  {
    kind: { type: String, enum: ['coupon', 'automatic'], default: 'coupon' },
    code: { type: String, uppercase: true, trim: true, match: /^[A-Z0-9_-]{3,20}$/ },
    name: localized({ required: true }), // shown on banners and in the price summary
    description: localized({ maxlength: 300 }),
    percentOff: { type: Number, min: 1, max: 100 }, // set this …
    amountOff: money({ min: 1 }), // … or this (whole Taka), not both
    maxDiscount: money({ min: 1 }), // cap for percentage discounts
    minOrder: money({ default: 0 }),
    startsAt: Date,
    endsAt: Date,
    usageLimit: { type: Number, min: 1 }, // total uses; empty = unlimited
    perCustomerLimit: { type: Number, min: 1, default: 1 },
    usedCount: { type: Number, min: 0, default: 0 },
    // Conditions. An empty list means "any".
    services: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    serviceAreas: [{ type: Schema.Types.ObjectId, ref: 'ServiceArea' }],
    frequencies: [{ type: String, enum: FREQUENCIES }], // e.g. weekly plans only
    firstBookingOnly: { type: Boolean, default: false },
    showOnWebsite: { type: Boolean, default: false }, // banner on the home and service pages
    bannerImage: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

promotionSchema.pre('validate', function promotionChecks() {
  if (this.kind === 'coupon' && !this.code) this.invalidate('code', 'Coupons need a code');
  if (Boolean(this.percentOff) === Boolean(this.amountOff)) {
    this.invalidate('percentOff', 'Set either percentOff or amountOff');
  }
  if (this.startsAt && this.endsAt && this.endsAt <= this.startsAt) {
    this.invalidate('endsAt', 'endsAt must be later than startsAt');
  }
});

/** Discount in whole Taka for a subtotal (0 when the minimum order isn't reached). */
promotionSchema.methods.discountFor = function discountFor(subtotal) {
  if (subtotal < this.minOrder) return 0;
  let discount = this.percentOff ? Math.round((subtotal * this.percentOff) / 100) : this.amountOff;
  if (this.maxDiscount) discount = Math.min(discount, this.maxDiscount);
  return Math.min(discount, subtotal);
};

/** True if the code can be used now: switched on, started, not ended and not used up. */
promotionSchema.methods.isUsable = function isUsable() {
  const now = new Date();
  if (!this.isActive) return false;
  if (this.startsAt && this.startsAt > now) return false;
  if (this.endsAt && this.endsAt < now) return false;
  if (this.usageLimit && this.usedCount >= this.usageLimit) return false;
  return true;
};

promotionSchema.index(
  { code: 1 },
  { unique: true, partialFilterExpression: { code: { $type: 'string' } } },
);
promotionSchema.index({ isActive: 1, kind: 1, endsAt: 1 });

export default mongoose.model('Promotion', promotionSchema);
