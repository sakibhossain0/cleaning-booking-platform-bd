import mongoose from 'mongoose';
import { DEFAULT_LANGUAGE, LANGUAGES } from './shared.js';

const { Schema } = mongoose;

export const NOTIFICATION_TEMPLATES = [
  'login_code', // 6-digit SMS code for login and checkout
  'booking_received', // saved, waiting for payment
  'booking_confirmed', // the automatic confirmation (SMS + email)
  'payment_receipt',
  'payment_failed',
  'booking_reminder', // the evening before the visit
  'booking_rescheduled',
  'booking_cancelled',
  'cleaner_assigned', // sent to the cleaner
  'review_request', // after the visit
  'contact_auto_reply',
  'password_reset',
];

// Log of every SMS, email or WhatsApp message sent. Admins can see and resend messages,
// and a retried webhook can check it to avoid sending the same message twice.
const notificationSchema = new Schema(
  {
    channel: { type: String, enum: ['sms', 'email', 'whatsapp'], required: true },
    template: { type: String, enum: NOTIFICATION_TEMPLATES, required: true },
    to: { type: String, required: true, trim: true }, // phone number or email address
    language: { type: String, enum: LANGUAGES, default: DEFAULT_LANGUAGE },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' },
    attempts: { type: Number, min: 0, default: 0 },
    providerMessageId: String,
    error: String,
    sentAt: Date,
  },
  { timestamps: true },
);

notificationSchema.index({ booking: 1, template: 1 });
notificationSchema.index({ status: 1, createdAt: 1 }); // retry queue
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 }); // kept 1 year

export default mongoose.model('Notification', notificationSchema);
