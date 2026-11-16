import mongoose from 'mongoose';
import { BD_MOBILE, DEFAULT_LANGUAGE, EMAIL, LANGUAGES } from './shared.js';

const { Schema } = mongoose;

// Contact form messages and quote requests (large offices, building handovers …).
const contactMessageSchema = new Schema(
  {
    kind: { type: String, enum: ['contact', 'quote'], default: 'contact' },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, match: BD_MOBILE }, // a phone or an email is required
    email: { type: String, lowercase: true, trim: true, match: EMAIL },
    service: { type: Schema.Types.ObjectId, ref: 'Service' },
    area: { type: Schema.Types.ObjectId, ref: 'ServiceArea' },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    preferredContact: { type: String, enum: ['phone', 'whatsapp', 'messenger', 'email'], default: 'phone' },
    language: { type: String, enum: LANGUAGES, default: DEFAULT_LANGUAGE },
    consentAt: { type: Date, required: true }, // accepted the privacy policy
    status: { type: String, enum: ['new', 'in_progress', 'closed', 'spam'], default: 'new' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    adminNotes: { type: String, maxlength: 2000 },
    meta: { page: String, ip: String, userAgent: String }, // for spam checks
  },
  { timestamps: true },
);

contactMessageSchema.pre('validate', function needsAWayToReply() {
  if (!this.phone && !this.email) this.invalidate('phone', 'Give a phone number or an email');
});

contactMessageSchema.index({ status: 1, createdAt: -1 }); // admin inbox

export default mongoose.model('ContactMessage', contactMessageSchema, 'contactMessages');
