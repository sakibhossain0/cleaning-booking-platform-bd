import mongoose from 'mongoose';
import { BD_MOBILE, DEFAULT_LANGUAGE, EMAIL, HHMM, localized, TIMEZONE } from './shared.js';

const { Schema } = mongoose;

const openingHoursSchema = new Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 }, // 0 = Sunday … 5 = Friday
    open: { type: String, match: HHMM },
    close: { type: String, match: HHMM },
  },
  { _id: false },
);

// A recurring gap in the day when no job may run, e.g. Friday Jumu'ah prayer.
const breakSchema = new Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    start: { type: String, required: true, match: HHMM },
    end: { type: String, required: true, match: HHMM },
    label: { type: String, trim: true },
  },
  { _id: false },
);

// One document (_id 'site') with everything an admin can change without a deploy.
// Secrets (Stripe, bKash and Nagad keys, SMS gateway, Maps server key) live in environment variables.
const settingSchema = new Schema(
  {
    _id: { type: String, default: 'site' },
    business: {
      name: { type: String, trim: true },
      legalName: { type: String, trim: true },
      tradeLicence: { type: String, trim: true },
      bin: { type: String, trim: true, match: /^\d{9,13}$/ }, // VAT business identification number
      email: { type: String, lowercase: true, trim: true, match: EMAIL },
      hotline: { type: String, trim: true }, // shown in the header, e.g. a 16XXX short code
      whatsapp: { type: String, match: BD_MOBILE }, // number behind the WhatsApp button
      messengerUrl: { type: String, trim: true }, // https://m.me/<page>
      facebookPageUrl: { type: String, trim: true },
      address: { type: String, trim: true }, // office address on one line
      openingHours: [openingHoursSchema],
      socials: { facebook: String, instagram: String, youtube: String, linkedin: String },
    },
    languages: { type: [String], default: ['en', 'bn'] }, // enabled languages, in menu order
    defaultLanguage: { type: String, default: DEFAULT_LANGUAGE },
    currency: { type: String, default: 'BDT' },
    timezone: { type: String, default: TIMEZONE },
    vatRate: { type: Number, min: 0, max: 1, default: 0.15 }, // standard VAT; confirm the rate for the service
    pricesIncludeVat: { type: Boolean, default: true },
    booking: {
      slotMinutes: { type: Number, min: 15, default: 30 }, // time-slot grid
      minLeadHours: { type: Number, min: 0, default: 12 }, // earliest start, counted from now
      maxAdvanceDays: { type: Number, min: 1, default: 30 },
      bufferMinutes: { type: Number, min: 0, default: 60 }, // travel between two jobs in Dhaka traffic
      dayStart: { type: String, match: HHMM, default: '08:00' },
      dayEnd: { type: String, match: HHMM, default: '20:00' },
      workingDays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] }, // every day
      breaks: {
        type: [breakSchema],
        default: () => [{ day: 5, start: '12:30', end: '14:30', label: "Jumu'ah prayer" }],
      },
      blockedDates: [Date], // Eid and other public holidays, set each year
      freeCancellationHours: { type: Number, min: 0, default: 12 },
      holdMinutes: { type: Number, min: 5, default: 15 }, // slot held while paying online
    },
    payments: {
      mode: { type: String, enum: ['test', 'live'], default: 'test' }, // test = Stripe sandbox and wallet sandboxes
      card: { type: Boolean, default: true }, // Stripe
      bkash: { type: Boolean, default: true },
      nagad: { type: Boolean, default: true },
      cash: { type: Boolean, default: true }, // pay the team after the job
      cashNeedsVerifiedPhone: { type: Boolean, default: true }, // SMS code before a cash booking is accepted
    },
    integrations: {
      googleAnalyticsId: { type: String, trim: true, match: /^G-[A-Z0-9]+$/ }, // GA4
      metaPixelId: { type: String, trim: true, match: /^\d{10,20}$/ },
      googlePlaceId: { type: String, trim: true }, // Google rating, read live from the Places API
      facebookPageId: { type: String, trim: true }, // Facebook rating, read live from the Graph API
      mapsProvider: { type: String, enum: ['google', 'barikoi'], default: 'google' },
    },
    homepage: { heroTitle: localized(), heroSubtitle: localized(), heroImage: String },
    seo: { defaultTitle: localized(), defaultDescription: localized(), ogImage: String },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

/** The settings document, created with defaults the first time it is read. */
settingSchema.statics.current = async function current() {
  return (await this.findById('site')) ?? this.create({ _id: 'site' });
};

export default mongoose.model('Setting', settingSchema);
