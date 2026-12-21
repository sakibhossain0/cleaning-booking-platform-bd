import mongoose from 'mongoose';

const { Schema } = mongoose;

/*
 * Shared building blocks for every model. The platform runs in Bangladesh.
 *
 * Money is stored as whole Taka (BDT): 2340 means ৳2,340. Poisha are not used.
 * Format it in the browser with Intl.NumberFormat('en-IN', { style: 'currency', currency: 'BDT' })
 * for lakh grouping (৳2,340 · ৳4,85,600), or 'bn-BD' for Bangla digits.
 * Stripe expects the smallest unit (poisha), so send stripeAmount(total) to Stripe.
 */

// English is the default language; Bangla is the second. English text is required, and missing
// Bangla text falls back to English. To add a language later, add it here and to Setting.languages.
export const LANGUAGES = ['en', 'bn'];
export const DEFAULT_LANGUAGE = 'en';
export const REQUIRED_LANGUAGES = ['en'];
export const TIMEZONE = 'Asia/Dhaka'; // UTC+6 all year, no daylight saving

export const PROPERTY_TYPES = ['apartment', 'duplex', 'office', 'commercial'];
// daily = a part-time maid visiting six days a week
export const FREQUENCIES = ['once', 'daily', 'weekly', 'biweekly', 'monthly'];
// What the customer picks at checkout. card = Stripe (cards, Apple Pay, Google Pay).
export const PAYMENT_METHODS = ['card', 'bkash', 'nagad', 'cash'];
export const GENDER_PREFERENCES = ['any', 'female', 'male'];

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BD_MOBILE = /^\+8801[3-9]\d{8}$/; // stored in E.164: +8801712345678
export const BD_POST_CODE = /^\d{4}$/; // e.g. 1212 for Gulshan
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/; // "14:30", Dhaka time

const LANGUAGE_KEY = /^[a-z]{2}(-[A-Z]{2})?$/;

/** A translatable text field stored as { en: '…', bn: '…' }. Required ones need English. */
export function localized({ required = false, maxlength } = {}) {
  return {
    type: Map,
    of: maxlength ? { type: String, trim: true, maxlength } : { type: String, trim: true },
    required,
    validate: {
      validator(value) {
        if (!value || value.size === 0) return !required;
        for (const key of value.keys()) {
          if (!LANGUAGE_KEY.test(key)) return false;
        }
        return !required || REQUIRED_LANGUAGES.every((lang) => Boolean(value.get(lang)));
      },
      message: '{PATH} needs English text',
    },
  };
}

/** Text of a localized field in one language, falling back to English. */
export function translate(field, lang = DEFAULT_LANGUAGE) {
  if (!field) return '';
  const get = (key) => (field instanceof Map ? field.get(key) : field[key]);
  return get(lang) ?? get(DEFAULT_LANGUAGE) ?? '';
}

/** A whole-Taka amount. Pass extra options such as { required: true } or { default: 0 }. */
export function money(options = {}) {
  return {
    type: Number,
    min: 0,
    validate: { validator: Number.isInteger, message: '{PATH} must be a whole number of Taka' },
    ...options,
  };
}

/** Stripe takes BDT in poisha: ৳2,340 → 234000. */
export const stripeAmount = (taka) => Math.round(taka * 100);

/** "01712-345678", "8801712345678" or "+880 1712 345678" → "+8801712345678"; null if not a BD mobile. */
export function normaliseBdMobile(input) {
  const digits = String(input ?? '').replace(/\D/g, '');
  let local = digits;
  if (digits.startsWith('880')) local = digits.slice(3);
  else if (digits.startsWith('0')) local = digits.slice(1);
  const e164 = `+880${local}`;
  return BD_MOBILE.test(e164) ? e164 : null;
}

/** "Gulshan 2" → "gulshan-2". The slug is the name used in web addresses. */
export function makeSlug(text) {
  return String(text).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// GeoJSON point, [longitude, latitude], from Google Maps or Barikoi.
export const pointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: {
      type: [Number],
      default: undefined,
      required: true,
      validate: {
        validator: (c) => c.length === 2 && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90,
        message: 'coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false },
);

// GeoJSON polygon drawn on the admin map: [[[lng, lat], …, the first point again]].
export const polygonSchema = new Schema(
  {
    type: { type: String, enum: ['Polygon'], default: 'Polygon', required: true },
    coordinates: { type: [[[Number]]], default: undefined, required: true },
  },
  { _id: false },
);

// A Bangladeshi address. Few people know their post code and street addresses are informal,
// so the area, a landmark and the map pin carry most of the weight.
export const addressSchema = new Schema({
  label: { type: String, trim: true, maxlength: 40 }, // "Home", "Office"
  house: { type: String, required: true, trim: true, maxlength: 60 }, // "House 12" or holding no.
  road: { type: String, trim: true, maxlength: 60 }, // "Road 45"
  block: { type: String, trim: true, maxlength: 40 }, // "Block C", "Sector 7"
  flat: { type: String, trim: true, maxlength: 40 }, // "Flat 7B, 7th floor"
  area: { type: Schema.Types.ObjectId, ref: 'ServiceArea' }, // Gulshan 2, Dhanmondi …
  areaName: { type: String, trim: true }, // copy of the area name, for printing
  city: { type: String, required: true, trim: true, default: 'Dhaka' },
  postCode: { type: String, match: BD_POST_CODE }, // optional
  landmark: { type: String, trim: true, maxlength: 120 }, // "Near Gulshan 2 circle"
  location: { type: pointSchema, default: undefined }, // map pin the team navigates to
  mapPlaceId: { type: String, trim: true }, // Google place_id or Barikoi place id
});
