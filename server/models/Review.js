import mongoose from 'mongoose';
import { LANGUAGES } from './shared.js';

const { Schema } = mongoose;

// Reviews written on this website after a completed booking. Google and Facebook ratings are
// not copied here: they are read live from their APIs (Setting.integrations), because their
// terms limit storing that content.
const reviewSchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    cleaners: [{ type: Schema.Types.ObjectId, ref: 'Cleaner' }],
    authorName: { type: String, required: true, trim: true, maxlength: 60 }, // public, e.g. "Nusrat J."
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'rating must be a whole number' },
    },
    comment: { type: String, trim: true, maxlength: 2000 }, // in English or Bangla
    language: { type: String, enum: LANGUAGES },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    isFeatured: { type: Boolean, default: false }, // testimonial on the home page
    reply: {
      text: { type: String, trim: true, maxlength: 1000 },
      at: Date,
      by: { type: Schema.Types.ObjectId, ref: 'User' },
    },
  },
  { timestamps: true },
);

reviewSchema.index({ booking: 1 }, { unique: true }); // one review per booking
reviewSchema.index({ status: 1, isFeatured: -1, createdAt: -1 }); // testimonials
reviewSchema.index({ service: 1, status: 1, createdAt: -1 }); // reviews on a service page
reviewSchema.index({ cleaners: 1, status: 1 }); // cleaner ratings

export default mongoose.model('Review', reviewSchema);
