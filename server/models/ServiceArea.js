import mongoose from 'mongoose';
import { BD_POST_CODE, localized, money, pointSchema, polygonSchema } from './shared.js';

const { Schema } = mongoose;

// Neighbourhoods the company serves, e.g. Gulshan 2, Banani, Dhanmondi, Uttara.
// Customers pick their area from a list or drop a pin; the pin is matched to a boundary.
const serviceAreaSchema = new Schema(
  {
    name: localized({ required: true }), // { en: 'Gulshan 2', bn: 'গুলশান ২' }
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true }, // /areas/gulshan-2
    city: { type: String, required: true, trim: true, default: 'Dhaka' },
    zone: { type: String, trim: true }, // operations zone, e.g. 'North Dhaka'
    boundary: { type: polygonSchema, default: undefined }, // drawn on the admin map
    center: { type: pointSchema, default: undefined }, // label position on the map
    postCodes: [{ type: String, match: BD_POST_CODE }], // optional extra match, e.g. '1212'
    travelFee: money({ default: 0 }),
    minimumOrder: money({ default: 0 }),
    services: [{ type: Schema.Types.ObjectId, ref: 'Service' }], // empty = every service
    intro: localized(), // text for the area landing page (local SEO)
    seo: { title: localized({ maxlength: 70 }), description: localized({ maxlength: 170 }) },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

/** Booking step 1: the active area whose boundary contains a map pin. */
serviceAreaSchema.statics.findByPoint = function findByPoint(lng, lat) {
  return this.findOne({
    isActive: true,
    boundary: { $geoIntersects: { $geometry: { type: 'Point', coordinates: [lng, lat] } } },
  });
};

/** Booking step 1: areas matching typed text in English or Bangla, or a post code. */
serviceAreaSchema.statics.search = function search(text, limit = 8) {
  const safe = String(text).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(safe, 'i');
  return this.find({ isActive: true, $or: [{ 'name.en': re }, { 'name.bn': re }, { postCodes: safe }] })
    .sort({ sortOrder: 1 })
    .limit(limit);
};

serviceAreaSchema.index({ boundary: '2dsphere' });
serviceAreaSchema.index({ city: 1, isActive: 1, sortOrder: 1 });
serviceAreaSchema.index({ postCodes: 1 });

export default mongoose.model('ServiceArea', serviceAreaSchema, 'serviceAreas');
