import mongoose from 'mongoose';
import { FREQUENCIES, localized, money, PROPERTY_TYPES } from './shared.js';

const { Schema } = mongoose;

// Booking step 3: property type and size. Bangladeshi homes are described by bedrooms and
// square feet ("3 bed, 1,600 sft"); offices by square feet.
const sizeOptionSchema = new Schema(
  {
    propertyType: { type: String, enum: PROPERTY_TYPES, required: true },
    code: { type: String, required: true, trim: true }, // '1bed' … '5bed+', or 'upto-1000sqft'
    label: localized({ required: true }), // { en: '3 bed', bn: '৩ বেড' }
    bedrooms: { type: Number, min: 0 },
    maxSqft: { type: Number, min: 0 }, // upper bound of this size band
    recommendedHours: { type: Number, min: 0.5, max: 24 },
    recommendedCleaners: { type: Number, min: 1, max: 10, default: 1 },
    fixedPrice: money(), // only when pricing.model is 'fixed'
  },
  { _id: false },
);

// Items priced one by one (pricing.model 'per_unit'): sofa seats, bathrooms, water tanks …
const unitOptionSchema = new Schema(
  {
    code: { type: String, required: true, trim: true }, // 'sofa-seat', 'tank-1000l'
    label: localized({ required: true }),
    price: money({ required: true }),
    minutesPerUnit: { type: Number, min: 0, default: 30 }, // sizes the time slot
    maxQuantity: { type: Number, min: 1, default: 10 },
  },
  { _id: false },
);

const textItemSchema = new Schema({ text: localized({ required: true }) }, { _id: false });
const faqSchema = new Schema(
  { question: localized({ required: true }), answer: localized({ required: true }) },
  { _id: false },
);

const serviceSchema = new Schema(
  {
    // One slug for both languages: /services/deep-cleaning and /bn/services/deep-cleaning.
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(-[a-z0-9]+)*$/,
    },
    name: localized({ required: true }), // { en: 'Deep cleaning', bn: 'ডিপ ক্লিনিং' }
    category: { type: String, enum: ['home', 'office', 'specialised'], required: true },
    shortDescription: localized({ maxlength: 200 }),
    description: localized(), // sanitised rich text for the service page
    included: [textItemSchema], // "What's included" checklist
    images: { hero: String, thumbnail: String, gallery: [String] },
    propertyTypes: [{ type: String, enum: PROPERTY_TYPES }], // offered in booking step 3
    frequencies: { type: [{ type: String, enum: FREQUENCIES }], default: ['once'] },
    pricing: {
      model: { type: String, enum: ['hourly', 'fixed', 'per_unit'], required: true },
      hourlyRate: money(), // per cleaner per hour (hourly model)
      minHours: { type: Number, min: 0.5, default: 2 },
      maxHours: { type: Number, max: 24, default: 8 },
      hourStep: { type: Number, min: 0.25, default: 0.5 },
      minCleaners: { type: Number, min: 1, default: 1 },
      maxCleaners: { type: Number, max: 10, default: 4 },
      fromPrice: money(), // "from ৳350" on cards
      fromPriceUnit: localized(), // "/ hour", "/ seat", "/ month" after the from price
    },
    sizeOptions: [sizeOptionSchema],
    unitOptions: [unitOptionSchema],
    faqs: [faqSchema],
    seo: {
      title: localized({ maxlength: 70 }),
      description: localized({ maxlength: 170 }),
      ogImage: String,
    },
    // "Remove" a service by setting isActive to false: it leaves the site, old bookings keep their link.
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

serviceSchema.pre('validate', function checkPricing() {
  const p = this.pricing ?? {};
  if (p.model === 'hourly' && p.hourlyRate == null) {
    this.invalidate('pricing.hourlyRate', 'Hourly services need an hourly rate');
  }
  if (p.model === 'fixed' && !this.sizeOptions.some((s) => s.fixedPrice != null)) {
    this.invalidate('sizeOptions', 'Fixed-price services need a price for each property size');
  }
  if (p.model === 'per_unit' && this.unitOptions.length === 0) {
    this.invalidate('unitOptions', 'Per-unit services need at least one unit option');
  }
  if (p.minHours > p.maxHours) this.invalidate('pricing.maxHours', 'maxHours must be ≥ minHours');
  if (p.minCleaners > p.maxCleaners) {
    this.invalidate('pricing.maxCleaners', 'maxCleaners must be ≥ minCleaners');
  }
});

serviceSchema.index({ isActive: 1, sortOrder: 1 });

export default mongoose.model('Service', serviceSchema);
