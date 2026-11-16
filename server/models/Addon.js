import mongoose from 'mongoose';
import { localized, money } from './shared.js';

const { Schema } = mongoose;

// Extras offered in booking step 6: ceiling fans, window grills, inside the fridge,
// kitchen hood, cleaning supplies …
const addonSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true }, // 'ceiling-fan'
    name: localized({ required: true }),
    description: localized({ maxlength: 200 }),
    icon: String,
    // fixed = once per booking · per_hour = × booked hours · per_unit = × quantity (fans, windows)
    priceType: { type: String, enum: ['fixed', 'per_hour', 'per_unit'], default: 'fixed' },
    price: money({ required: true }),
    extraMinutes: { type: Number, min: 0, default: 0 }, // added to the job length, per unit
    maxQuantity: { type: Number, min: 1, default: 1 },
    services: [{ type: Schema.Types.ObjectId, ref: 'Service' }], // empty = offered with every service
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

/** Add-ons a customer can pick for one service. */
addonSchema.statics.forService = function forService(serviceId) {
  return this.find({
    isActive: true,
    $or: [{ services: serviceId }, { services: { $size: 0 } }],
  }).sort({ sortOrder: 1 });
};

addonSchema.index({ isActive: 1, services: 1 });

export default mongoose.model('Addon', addonSchema);
